# FinanceFlow – TODO & Roadmap

> **Zdrojový soubor (základ):** `todo_consolidated_2026-05-15_s6_v2.md` (konsolidace Sessions 1–6)
> **Aplikované patche Session 8:** `patch-session8.md` (2026-05-24), verze v6.51–v6.65
> **Předchozí patche Session 7:** sekce todo ze souboru `patch-session7-COMBINED(1).md` – Session 7.0 (2026-04-25) + Session 7.1 (2026-04-30)
> **Procedura:** Aplikace S7 combined patche. Dočasná ID z patche (TODO-049–055 → přečíslováno na TODO-056–062, nová TODO-063–072). Označeno `**(Session 7.0)**` / `**(Session 7.1)**`.
> **Datum poslední aktualizace:** 2026-05-15
>
> Konsolidovaný dokument ze **7 sessions (vč. 7.1)**. Úkoly přečíslovány pod unikátní ID `TODO-001+`. Každý záznam označen zdrojovou session: `**(Session N)**`.
> Doplnění ze `s5` jsou označena `**(Merge S1-5)**`.
> Poslední aktualizace: 2026-05-28 (Session 9 patch).
> **Doplnění Session 18** (2026-08-03, `patch-session18.md`): TL;DR přepočítáno, nová sekce na konci souboru. TL;DR mezi Session 9 a 18 nebyla průběžně udržovaná — čísla níže odrážejí až stav po S18.
> **Doplnění Session 23** (2026-09-25): řádky Session 23 v TL;DR a ROADMAP, nová sekce na konci souboru.
> **Doplnění Session 25** (2026-10-09): na konci souboru nová sekce „Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61“ včetně dodatku v11.28–v11.30. Přehled v `doc/Summary_s25.md`.
> **Doplnění Session 27** (2026-10-23): na konci souboru nová sekce „Session 27 · v11.90 → v12.10“ (TODO-358–371, dokončené TODO-354/355/356/301). Přehled v `doc/Summary_s27.md`.
> **Doplnění Session 29** (2026-11-23): na konci souboru sekce „Dodatek Session 29 · v12.62–v12.69“ (starší v12.43–v12.61 v sekcích „Audit S29“, „v12.50“ … „Bezpečnostní kontrola S29“). Přehled v `doc/Summary_s29.md`, plán `doc/PLAN-SESSION-30.md`. Dokončeno v S29: ✅ TODO-374, 377, 380, 385, 386; nové TODO-395–399.
> **Doplnění Session 30 (průběžně)** (2026-11-28): na konci souboru sekce „Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav)“. Přehled v `doc/Summary_s30.md`.

>
> ## ➡️ Aktuální přehled otevřených úkolů: [`OTEVRENE-UKOLY.md`](OTEVRENE-UKOLY.md)
> Tenhle soubor je archiv s podrobnostmi. TL;DR a sekce před Session 30 už stav neodrážejí.

---

## 📋 TL;DR – Stav TODO

> ⚠️ Tabulka níže je **přepočítaná k Session 18** (2026-08-03) — čísla ze Session 9 už dávno neplatila. Priority P1–P3 jsou u novějších úkolů orientační podle textu zápisu, ne přeznačené zpětně.
> **Session 27 dodatek** (2026-10-26, v12.11–v12.12): na konci souboru – TODO-358 hotovo, nové TODO-372 (graf Za co utrácíš), TODO-373, audit vybraného měsíce.

| Priorita | Otevřené | Příklady |
|---|---|---|
| 🔴 Kritické (P1) | 3 | **Diff-read fáze 2b** (TODO-177 dokončení — agregáty `stats/{YYYY}` byly ve v9.55 odstraněny spolu s oknem, viz S18), **Report dokončení** (TODO-193), **Měsíční review fáze 2–4** (TODO-198) |
| 🟡 Střední (P2) | ~14 | TODO-182, 187, 190–192, 194–197, 199, **TODO-211 predikce příjmů** (S18, plán hotov) |
| 🟢 Nízké (P3) | ~19 | TODO-189, Sekce B auditu (13 kandidátů na zrušení, S18 nezavřena), TWA/Google Play (čeká SHA-256) |
| 🔵 Nice-to-have (P4) | ~8 | beze změny ze Session 9, needitováno |
| 💡 Nápady | ~20 | beze změny ze Session 9, needitováno |

**Celkem otevřených úkolů:** ~67 (odhad — P4/nápady nebyly v S10–18 revidovány, viz poznámka výše)
**Dokončeno Session 7.0 (v6.49):** TODO-056 Plány a cíle ✅, TODO-057 Měsíční report záložky ✅, TODO-058 Budoucí platby ✅, TODO-059 Advisor+Aktiva ✅, TODO-060 Bubble chart ✅, PDF chunking (TODO-005 ✅)
**Dokončeno Session 7.1 (v6.49–v6.50):** TODO-063 Bank NaN fix ✅, TODO-064 O aplikaci banner ✅, TODO-065 helpers funkce ✅, TODO-066 PDF JSON parsing ✅, TODO-071 Progres schema ✅, TODO-072 Plány záložka ✅ (deployment fix)
**Otevřené Session 7.1:** TODO-067 report přepočet ⚠️ (projects.js částečně), TODO-068 bubliny pod lištu ⚠️, TODO-069 Gradient prázdný ⚠️, TODO-070 tooltip bubliny ⚠️
**Dokončeno Session 8 (v6.51–v6.65):** TODO-023 Admin členství ✅, TODO-074 Detektor úspor ✅
**Nové Session 8:** TODO-072–077
**Dokončeno Session 9 (v6.74–v7.05):** TODO-006 ✅, TODO-008 ✅, TODO-014 ✅, TODO-015 ✅, TODO-079 ✅, TODO-081 ✅, TODO-082 ✅, TODO-086 ✅, TODO-087 ✅
**Nové Session 9:** TODO-083–092
**Dokončeno Session 23 (v10.84–v11.04):** TODO-277, 282, 289 (admin), 290, 293, 294, 295, 304, 305, 310
**Otevřené P1:** TODO-301 (druhý otisk pro assetlinks po nahrání do Play), TODO-312 (Mapa položek – osobní vrstva)
**Poslední aktualizace:** 2026-09-25 (Session 23)

---

## ⚠️ Překryvy a konflikty napříč sessions

| # | Téma | Sessions | Stav / rozhodnutí |
|---|---|---|---|
| A | **Platební provider** | S1: **GoPay** 99/699 Kč vs S3: **Stripe/Paddle** | 🔴 **Otevřené rozhodnutí** – nutno vybrat jeden |
| B | **PWA / Service Worker / offline** | S1 P2, S2 Nízká, S3 P3, S4 Nízká (TODO-07) | ⚠️ Částečně hotové – S4 přes IndexedDB (`offline-sync.js`), zbývá Service Worker pro plný offline |
| C | **Push notifikace** | S1 P4, S2 Vysoká, S3 P3 | ⚠️ Různá priorita – sjednoceno na P3 (viz níže) |
| D | **Export PDF/XLSX** | S1 P4, S2 Střední, S3 P3 | ⚠️ Sjednoceno na P3 |
| E | **Měny (EUR/USD/GBP)** | S1 P4, S2 Nízká, S3 P3 | ⚠️ Sjednoceno na P3 |
| F | **Lokalizace EN/SK** | S1 P3, S2 Nízká | Sjednoceno na P3 |
| G | **Google Play** | S2 Nízká, S3 Q4 milestone | P3 |
| H | **Playwright testy** | S3 P2 vs S4 Nízká (TODO-08) | S3 je novější, ale S4 je nejnovější → P3 (detail TODO-08) |
| I | **Bundling (Vite/esbuild)** | S2 Nízká – jen zde | P3 |
| J | **Komunita – průměry domácností** | S2 Nápady, S3 P3 | P3 |
| K | **Nákupní seznam** | S2 Vysoká | ✅ **Funkční** – prokázáno implementací Plány a cíle v S7.1 (záložky uvnitř `nakup.js`). TODO-047 průzkum splněn praxí. |
| L | **COICOP auto-učení** | S1 P2 | ✅ Pravděpodobně dokončeno (v S2+ existuje `coicop_corrections` v Firebase) |
| M | **PIN pad** | S3 P1 | ✅ **Dokončeno** (potvrzeno uživatelem – viz `bugs.md`) |
| N | **Grafy fix** | S3 P1 → S5 partial → **S6 potvrzeno** | ✅ **Dokončeno** – FIX-042–045 (S5) potvrzeno Milanem v S6 |
| O | **Firebase Rules admin** | S4 TODO-01 | ✅ **Dokončeno S6** – nasazeno do Firebase Console, 403 se nevrací |
| P | **GitHub Pages cluster** | S5 | ✅ **Dokončeno S6** – GH Pages funguje z větve `dev`, CORS Worker opraven, Firebase Auth domain přidána |
| Q | **Worker v5 deploy** | S5 | ✅ **Dokončeno S6** – Worker v5 nasazen, `RESEND_API_KEY` v Cloudflare Secrets |
| R | **Predikce fix** | S5 OPEN-022 | ✅ **Dokončeno S6** – `computeYearForecast()` přidána do `helpers.js` (FIX-049) |
| S | **Email / Resend** | S3–S6 | ✅ **Dokončeno S6** – Worker v5 nasazen, `RESEND_API_KEY` v Secrets, Řešení A (Resend účet) úspěšné |
| T | **Sentry monitoring** | S6 | ⚠️ **Nasazeno S6** – async loader v `index.html`, DSN nastaven, čeká na ověření |
| X | **AI mapování kategorií** | S9 | ✅ **Dokončeno S9** – categoryMappings systém v app.js/ai.js/import.js (TODO-014) |
| Y | **COICOP auto-učení** | S1/S9 | ✅ **Dokončeno S9** – computeCoicopAggregates(), uploadCoicopToFirebase(), komunitní přehled (TODO-082) |
| U | **Dělení PDF** | S2–S7.0 | ✅ **Vyřešeno S7.0** – pdf.js text extraction + chunking 15 stránek/dávka. Viz TODO-005, ADR-032 |
| V | **Bubble chart vs donut** | S7.0/7.1 | ✅ **Implementováno** – 4 varianty A/B/C/D. ⚠️ OPEN-026, OPEN-027 otevřené |
| W | **Plány a cíle** | S7.0/7.1 | ⚠️ **Částečně** – kód hotov, záložka se nezobrazuje → TODO-072, OPEN-030 |

---

## 🔴 P1 – KRITICKÉ ÚKOLY (blokují funkčnost nebo hlavní roadmap)

### TODO-001 · ~~Firebase Rules pro Admin panel~~ ✅ DOKONČENO S6 **(Session 4 TODO-01)**
- **Soubor:** Firebase Console → Realtime Database → Rules
- **Problém:** `loadLowConf()` a `loadMappingStats()` vracíly 403.
- **(Session 6 update):** ✅ VYŘEŠENO – `database.rules.json` nasazen do Firebase Console. Chyba 403 se nevrací, Admin panel funguje.
- **🔗 Cross-reference:** `architecture.md` sekce 8.8, `decisions.md` ADR-018, `bugs.md` FIX-039.

### TODO-002 · Integrace offline transakcí do `app.js` **(Session 4 TODO-02 → Session 6 update)**
- **Soubor:** `app.js` (přesunuto z `transactions.js` — implementováno centrálně v `save()`)
- **Původní problém:** `OfflineSync.saveTxOffline()` existuje, ale nevolala se – transakce offline stále selžaly.
- **(Session 6 update):** ⚠️ IMPLEMENTOVÁNO – offline větev přidána do `save()` v `app.js`. **Čeká na ověření uživatelem.**
  ```javascript
  if (!navigator.onLine && window.OfflineSync) {
    const lastTx = S.transactions?.[S.transactions.length - 1];
    if (lastTx) {
      window.OfflineSync.saveTxOffline(lastTx).then(() => {
        showToast('⏳ Offline – transakce bude uložena po připojení k internetu');
      });
    }
    return;
  }
  ```
- **Funkční tok (Session Summary S6):**
  1. Uživatel přidá transakci offline → uloží se do `S.transactions` (lokální paměť)
  2. `save()` detekuje `!navigator.onLine` → uloží do IndexedDB fronty
  3. Zobrazí oranžový toast ⏳
  4. Badge ☁️ ukazuje počet čekajících transakcí
  5. Po obnovení připojení → `runSync()` automaticky synchronizuje s Firebase
- **Co testovat:** Vypnout internet → přidat transakci → ověřit toast a badge → zapnout internet → ověřit sync
- **🔗 Cross-reference:** `decisions.md` ADR-028, `architecture.md` sekce 6

### TODO-003 · ~~Email notifikace – EmailJS integrace~~ ✅ DOKONČENO S6 **(Session 3 P1)**
- **Stav:** Resend free tier omezení + security incident s klíčem (viz `bugs.md` OPEN-001)
- **Akce:**
  1. Jít na `emailjs.com` → vytvořit účet
  2. Vytvořit Gmail Service
  3. Vytvořit Email Template (proměnné: `from_name`, `from_email`, `msg_type`, `message`)
  4. Zkopírovat: Service ID, Template ID, Public Key → předat Claudovi
  5. Přidat do `premium.js` (nahradí Worker fallback)
- **Časový odhad:** 30 minut
- **Alternativa:** Zůstat u Resend + verifikovat doménu (viz `bugs.md` OPEN-001 Řešení B)
- **(Session 4 update):** Email integrace stále čeká na nasazení, priorita zůstává P1. **(Merge S1-5)**
- **(Session 5 update):** Worker v5 připraven v repu, klíč přesunut do `env.RESEND_API_KEY`.
- **(Session 6 update):** ✅ VYŘEŠENO – Použito Řešení A (ověření Resend účtu). Worker v5 nasazen, `RESEND_API_KEY` v Cloudflare Secrets, emaily fungují. EmailJS není potřeba.

### TODO-004 · ~~Grafy – znovu opravit~~ ✅ DOKONČENO S6 **(Session 3 P1, reopen, S5 partial fix, S6 potvrzeno)**
- **Soubory:** `charts.js`, `helpers.js`
- **Stav po S5:** Základní grafy (Obecné / Měsíční / Roční / Všechny roky) **opraveny v6.45** (FIX-042–045). ✅
- **Vedlejší efekt:** Sekce Predikce přestala fungovat → přesunuto do **TODO-049** (vyřešeno v S6).
- **(Session 6 update):** ✅ POTVRZENO Milanem – grafy fungují. TODO-049 (Predikce) také vyřešeno. Kompletně uzavřeno.
- **🔗 Cross-reference:** `bugs.md` OPEN-002 (uzavřeno)

> ⚠️ **Poznámka k verzi (Merge S1-5):** `todo_5_github.md` zachovával TODO-004 jako plně otevřený reopen. `todo_5_.md` + `todo_s6.md` ho správně označují jako částečně/plně vyřešený. Finálně uzavřeno v S6 potvrzením Milana. 🔗 Viz `bugs.md` OPEN-002.

### TODO-005 · ~~Dělení PDF~~ ✅ VYŘEŠENO S8 **(Session 2 → S7.0 → S7.1 reopen → S8 final)**
- **(Session 7.0):** pdf.js 3.11.174 text extraction + chunking 15 stránek/dávka nasazeno ✅
- **(Session 8 update):** ✅ VYŘEŠENO – FIX-067 (KB EUR prompt), FIX-068 (modal), FIX-068b (pořadí). 72/72 transakcí. Import Editor funguje.
- **🔗 Cross-reference:** `bugs.md` OPEN-003 (uzavřeno), FIX-067, FIX-068

### TODO-049 · ~~Opravit sekci Predikce~~ ✅ DOKONČENO S6 **(Session 5, 🔴 P1)**
- **Sekce:** Grafy → Predikce
- **(Session 6 update):** ✅ VYŘEŠENO – `computeYearForecast()` přidána do `helpers.js` (FIX-049).
- **🔗 Cross-reference:** `bugs.md` OPEN-022 (uzavřeno)

### TODO-050 · ~~Nasadit Cloudflare Worker v5~~ ✅ DOKONČENO S6 **(Session 5, 🔴 P1)**
- **(Session 6 update):** ✅ VYŘEŠENO – Worker v5 nasazen, CORS opraven, `RESEND_API_KEY` v Secrets.

### TODO-051 · ~~Nastavit `RESEND_API_KEY` v Cloudflare~~ ✅ DOKONČENO S6 **(Session 5, 🔴 P1)**
- **Problém:** Nový Resend API klíč nebyl nastavený v Cloudflare.
- **(Session 6 update):** ✅ VYŘEŠENO – Secret `RESEND_API_KEY` nastaven v Cloudflare Secrets, Worker v5 nasazen. Emaily fungují (Řešení A).

### TODO-078 · AI rozřazení transakcí při importu – keyword matching + Claude API **(Session 9, 🔵 P4)**
- **Popis:** Při importu z banky mají transakce jen název obchodníka, žádné kategorie → vše jako „Ostatní". Řešení ve třech fázích:
  1. **Fáze 1:** Lokální keyword tabulka (~150 obchodníků CZ) → rychlé, bezplatné, offline
  2. **Fáze 2:** Uživatelovo učení – aplikace si pamatuje `obchodník → kategorie` do Firebase (= TODO-014, ✅ hotovo S9)
  3. **Fáze 3:** Claude API pro nerozřazené transakce (batch, 1 API call na import)
- **Očekávaná přesnost:** ~70 % automaticky, ~30 % s UI návrhem „Vypadá to jako Jídlo & Nákupy, souhlasíš?"
- **Stav:** Fáze 2 dokončena (TODO-014, TODO-086). Fáze 1 a 3 odkládáme na fázi reálných uživatelů.
- **Poznámka:** Kalibrovat až s reálnou zpětnou vazbou uživatelů.
- **🔗 Cross-reference:** TODO-014 (categoryMappings ✅ S9), TODO-086 (Import doporučení ✅ S9)

### TODO-079 · ~~Uživatelská adopce kategorií – analytika využití~~ ✅ DOKONČENO S9 **(Session 9, Admin panel)**
- **Původní popis:** Sledovat která kategorie/podkategorie se reálně používá a která ne:
  - Počet transakcí přiřazených do každé kategorie/podkategorie
  - Které kategorie si uživatelé přidávají sami (custom vs. výchozí)
  - Které výchozí kategorie zůstávají prázdné (nikdy nepoužité)
  - Podíl transakcí v „Jiné/Ostatní" = míra nepokrytosti kategoriemi
- **Využití:** Ladění výchozí sady kategorií, identifikace chybějících kategorií, prioritizace vývoje
- **(Session 9 update):** ✅ VYŘEŠENO – tabulka využití, top podkategorie, custom badge implementovány v Admin panelu (`admin.js`). Viz FIX-084.

### TODO-080 · Aktualizace grafů po podkategoriích **(Session 9, 🟡 P2 – částečně)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: drill-down podkategorie L1/L2/L3 (bDrillL1/L2/L3).
- **Popis:** Po dokončení podkategorií transakcí aktualizovat všechny grafy a tabulky aby zobrazovaly podkategorii jako drill-down vrstvu:
  - Bubble chart – drill-down level 2 (podkategorie uvnitř kategorie)
  - Měsíční report – tabulka výdajů rozšířit o podkategorie
  - Statistiky – pie/bar chart na úrovni podkategorií
  - Advisor – expense structure chart s podkategoriemi
  - Finanční radar – detekce předplatných přes podkategorii „Předplatné"
- **Závislost:** Čeká na dokončení UI podkategorií a naplnění dat uživatelem
- **(Session 9 update):** ✅ Částečně implementováno – `stats.js` category breakdown + `projects.js` health rows. Drill-down v ostatních sekcích zůstává otevřené.

### TODO-081 · ~~Admin rozhraní – přiřazení COICOP čísla vlastním kategoriím~~ ✅ DOKONČENO S9 **(Session 9)**
- **Původní popis:** Uživatel může přidat vlastní kategorii (např. „Kryptoměny") – ta nemá `coicop` číslo. Admin (Milan) vidí v Admin panelu seznam kategorií bez `coicop` a může jim číslo přiřadit.
- **Rozsah:** `admin.js` – sekce „Kategorie bez COICOP", select 1–13 + tlačítko uložit → `assignCoicop()` propíše do Firebase všem uživatelům.
- **Poznámka:** Uživatel COICOP sám nevolí – byl by zmatený. Admin přiřazuje globálně.
- **(Session 9 update):** ✅ VYŘEŠENO – `assignCoicop()` implementováno (FIX-084). PATCH loop přes všechny uživatele s danou kategorií.
- **🔗 Cross-reference:** ADR-044, FIX-084

### TODO-082 · ~~COICOP agregáty – výpočet a komunitní přehled~~ ✅ DOKONČENO S9 **(Session 9)**
- **Původní popis:** `computeCoicopAggregates(D)` projde transakce, přiřadí každé `coicop` číslo (z kategorie nebo `coicopOverrides` podkategorie) a vrátí `{1: sum, ..., 13: sum}`. Zobrazení: sloupcový graf uživatel vs. ČSÚ průměr.
- **Duplicity:** Každá transakce se započítá jednou. Bez `coicop` → „nezařazeno".
- **Komunitní data:** Anonymní agregát (`/community/{uid}/coicop/{číslo}`) → průměr komunity FinanceFlow.
- **Závislost:** Vyžaduje TODO-081 pro pokrytí vlastních kategorií (✅ obojí hotovo S9).
- **(Session 9 update):** ✅ VYŘEŠENO – `computeCoicopAggregates()` + `uploadCoicopToFirebase()` + záložka COICOP v Komunitním přehledu (`helpers.js`, `admin.js`, v6.99).
- **🔗 Cross-reference:** ADR-044, `formulas.md` sekce COICOP agregáty


### TODO-083 · Sledování slev z letáků **(Session 9, 💡 nápad)**
- **Popis:** Tlačítko „🔍 Hledat slevy" u položky v Nákupním seznamu → otevře `kupi.cz/hledani?q={název}` (Varianta C – okamžitě). Varianta B (AI web_search Worker) jako doplněk.
- **Stav:** ❌ NEIMPLEMENTOVÁNO – pouze návrh. **(Session 10 oprava stavu):** Předchozí stav „Naimplementováno v S9" byl CHYBNÝ – v kódu (nakup.js) není žádný kupi.cz odkaz ani tlačítko hledat slevy (ověřeno auditem). Rozhodnutí Milana: zůstává jako návrh. Fázovaný plán viz ADR-054 (Fáze 1 = vlastní data, Fáze 2 = push, Fáze 3 = AI letáky + cron).

### TODO-084 · Cena/kg a cena/l tracking **(Session 9, 🟡 P2)**
- **Popis:** `extractUnit()` detekuje hmotnost/objem z názvu položky → `pricePerUnit`. Funguje v záložce Zdražování.
- **Stav:** ✅ Implementováno v v6.98 (`receipts.js`)
- **🔗 Cross-reference:** `formulas.md` sekce Cena/kg, ADR-046

### TODO-085 · Shrinkflation detektor **(Session 9, 🟡 P2)**
- **Popis:** Detekce poklesu hmotnosti >2% při zachování ceny. Badge 🔻 Shrinkflation v záložce Zdražování.
- **Stav:** ✅ Implementováno v v6.98 (`receipts.js`)
- **🔗 Cross-reference:** `formulas.md` sekce Shrinkflation, ADR-046

### TODO-086 · ~~Doporučené přiřazení transakcí z importu~~ ✅ DOKONČENO S9 **(Session 9)**
- **Popis:** Žlutý badge 🤖, `acceptAllSuggestions`, `recordSuggestionOverride`, admin záložka Doporučení.
- **Stav:** ✅ Implementováno v7.03

### TODO-087 · ~~Detektor úspor – vzorce chování~~ ✅ DOKONČENO S9 **(Session 9)**
- **Popis:** A) zbytečné utrácení, B) výplata efekt, C) jídlo venku, D) zdražení (propojeno s účtenkami).
- **Stav:** ✅ Implementováno v7.05 (`projects.js`)

### TODO-088 · Financial Freedom Ratio (FFR) **(Session 9, 🟡 P2)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: Financial Freedom Ratio (computeFFR).
- **Popis:** FFR = (Pasivní příjem / Měsíční výdaje) × 100. Pasivní příjem = kategorie označené jako pasivní (dividendy, nájem, úroky). Zobrazit v Finančním obrazu/Radaru.
- **Škála:** 0 % → závislost, 25–75 % → částečná svoboda, 100 % → finanční nezávislost, >100 % → růst bez práce.

### TODO-089 · Inflace životního stylu **(Session 9, 🟡 P2)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: inflace životního stylu (computeLifestyleInflation).
- **Popis:** Detekce že výdaje rostou rychleji než příjmy. Pokud příjem +10 % ale výdaje +15 % → alert „inflace životního stylu". Zobrazit v Finančním obrazu.

### TODO-090 · Asset Allocation vizualizace **(Session 9, 🟢 P3)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: Asset Allocation donut (assets.js).
- **Popis:** Rozložení majetku z `assets.js` – akcie/krypto/hotovost/nemovitosti jako donut/pie chart. Zobrazit v Finančním obrazu nebo Aktiva záložce.

### TODO-091 · Income Diversification Score **(Session 9, 🟢 P3)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: Income Diversification HHI.
- **Popis:** Počet a váha různých příjmových zdrojů. Jeden zdroj = vysoké riziko. Více zdrojů = stabilita. Score 0–100.

### TODO-092 · Wealth Momentum **(Session 9, 🟢 P3)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: Wealth Momentum.
- **Popis:** Rychlost růstu net worth za 12M. Průměrný přírůstek čistého jmění Kč/měs. Propojit s `assets.js`.


---

## 🔴 P1 – NOVÉ ÚKOLY Session 7.1

### TODO-067 · Měsíční report – přepočet dat dle periody **(Session 7.1, 🔴 P1)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: report přepočet dle periody (getActualRange).
- **Sekce:** Měsíční report → záložky 7D / 1M / 3M / 6M / 12M
- **Problém:** UI záložek přidáno, ale `computeHealthScores()` ignoruje `rMonth/rYear` — bere stále `S.curMonth/S.curYear` hardcoded. Přepínání záložek nemá efekt na data.
- **Root cause:** Datová logika záložek není implementována — jen UI shell.
- **(2026-05-19 update):** `projects.js` částečně opraven – `computeHealthScores(D, m, y)` přijímá volitelné m, y. `rMonth/rYear` se počítá před voláním. `getActual()` používá m, y místo `S.curMonth/S.curYear`. Ale report stále zobrazuje jen 1 hodnotu – chyba pravděpodobně v renderovací vrstvě nebo v datové agregaci.
- **(Session 8 update):** `projects.js` FIX-077 – `renderObraz()` baseline první měsíc s daty. Stále otevřeno – `computeHealthScores()` čeká na Excel konfiguraci.
- **🔗 Cross-reference:** `bugs.md` OPEN-029, TODO-057, ADR-042, ADR-043

### TODO-072 · ~~Plány a cíle – záložka se nezobrazuje~~ ✅ VYŘEŠENO **(Session 7.1, 2026-05-19)**
- **(2026-05-19 update):** ✅ VYŘEŠENO – problém byl v **nasazení**, ne v kódu. Na server byl nahraný starý `nakup.js` bez záložky. Po nahrání správného souboru záložka funguje.
- **🔗 Cross-reference:** `bugs.md` OPEN-030 (uzavřeno), ADR-034


---

## 🟡 P2 – STŘEDNÍ PRIORITA

### TODO-006 · ~~Globální error handler~~ ✅ DOKONČENO S9 **(Session 4 TODO-03)**
- **Problém:** Neočekávané JS výjimky mimo `try/catch` způsobí bílou obrazovku bez informace pro uživatele.
- **Akce:** Přidat do `app.js` nebo `helpers.js`:
  ```javascript
  window.addEventListener('error', (e) => showCrashScreen(e.message));
  window.addEventListener('unhandledrejection', (e) => showCrashScreen(e.reason));
  ```
- Implementovat „Něco se pokazilo – Zkusit znovu" obrazovku.

### TODO-007 · Monitoring chyb – Sentry **(Session 4 TODO-04)** ⚠️ NASAZENO S6 – OVĚŘIT
- **Problém:** Nevíme, kdy a kde aplikace padá u uživatelů, na jakých zařízeních.
- **(Session 6 update):** ⚠️ NASAZENO – Sentry async loader přidán do `index.html` (v6.48) před `</body>`. DSN: `3ce6efc6...ingest.de.sentry.io/...`. `tracesSampleRate: 0`, `integrations: []`. `Sentry.setUser()` v `app.js` po přihlášení (setTimeout 3000ms). **Čeká:** ověření příchodu events v Sentry dashboard.
- **⚠️ Historie implementace (Session Summary S6):**
  - **1. pokus (SELHAL):** Sentry script v `<head>` synchronně → způsobil **pád mobilní aplikace** a zpomalení webu. Dashboard zůstal prázdný.
  - **2. pokus (FUNKČNÍ):** Script injektován dynamicky **před `</body>`**, `async=true, defer=true`. Trojitý `try/catch` – pokud Sentry CDN selže, aplikace pokračuje. `tracesSampleRate: 0.1` (10%), Session Replay = 0%.
  - **Poznámka:** Warning "Sentry CDN unavailable" v omezených prostředích (Claude okno, firemní sítě) je **normální chování** – aplikace funguje.
- **Co testovat:** Ověřit příchod events v Sentry dashboard po přihlášení uživatele.
- **🔗 Cross-reference:** FIX-050, `decisions.md` ADR-025, `architecture.md` sekce 14

### TODO-008 · ~~Validace JSON odpovědí z AI~~ ✅ DOKONČENO S9 **(Session 4 TODO-05)**
- **Problém:** Když Claude vrátí jiný formát než se čeká, aplikace buď spadne nebo zobrazí prázdná data. `JSON.parse` bez schématu je křehký.
- **Akce:** Přidat ruční validaci schématu v `receipts.js` a `ai.js`:
  ```javascript
  if (!receipt.store || typeof receipt.total !== 'number') {
    throw new Error('Neplatný formát odpovědi – chybí store nebo total');
  }
  ```

### TODO-009 · Box plot přesun **(Session 3 P2)**
- **Soubor:** `charts.js`
- **Aktuálně:** Box plot je v záložce „Roční" (dává smysl až při více letech dat)
- **Akce:**
  - Záložka „Roční" – odebrat box plot
  - Záložka „Všechny roky" – přidat box plot per rok (srovnání roků)
  - Záložka „Měsíční" – přidat 12 box plotů (jeden per měsíc přes všechny roky)
- **🔗 Cross-reference:** `bugs.md` OPEN-005

### TODO-010 · Webová landing page **(Session 3 P2)**
- **Problém:** Žádná vstupní stránka pro nové uživatele (referral odkaz → rovnou login)
- **Obsah:** features, screenshots, FAQ, CTA „Vyzkoušet zdarma 30 dní"
- **Umístění:** `/landing.html` nebo samostatná doména
- **Potřeba pro:** referral systém

### TODO-011 · Predikce – ověřit modré hodnoty pro minulé měsíce **(Session 3 P2)**
- **Soubor:** `transactions.js` v6.41
- **Má být:** `actual` + modrá predikce (opacity 55%) + odchylka pro minulé měsíce
- **🔗 Cross-reference:** `bugs.md` OPEN-006

### TODO-012 · Nové kategorie z xlsx souboru **(Session 2 Vysoká)**
Sada kategorií k importu:
- **Auto:** Palivo, Pojištění, Opravy, STK, Havarijní pojištění, Parkovné
- **Předplatné:** YouTube Premium, Google One, Patreon, Noviny, Alza+, Aplikace
- **Sebevzdělání:** Kurzy, Školení, Cizí jazyk
- **Domácí mazlíček:** Jídlo, Pelíšek, Doktor
- **Trading:** Bybit, XTB
- **Pošta:** Zásilka, Clo, Dopis, Poštovné, Ověření podpisu
- **Cigarety:** Krabičky, Tabák, Příslušenství
- **Výběry ATM**
- **Rekonstrukce:** Zedník, Instalatér, Materiál, Kotel, Okna…
- **Zdraví rozšíření:** Oční, Zubní, Holič
- **Kultura a zábava:** Bruslení, Posilovna, Vstupenky, Kino, Zoo…

### TODO-013 · Kontrola duplikátů v záložce Transakce **(Session 2 Vysoká)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: detekce duplikátů transakcí (detectDuplicates/jaroWinkler, duplicates.js).
- Tlačítko „🔍 Zkontrolovat duplikáty" v záložce Transakce
- Spustí stejný editor jako při importu
- Uživatel může duplicitní transakce smazat

### TODO-014 · AI pamatuje mapování kategorií **(Session 2 Střední)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: AI pamatuje mapování kategorií (saveCategoryMapping).
- Při importu si AI zapamatuje: „LIDL → Jídlo & Nákupy"
- Uložit do Firebase: `users/{uid}/categoryMappings/{keyword}`
- Při dalším importu auto-přiřadit

### TODO-015 · Notifikace opakovaných plateb **(Session 2 Střední)**
- Upozornit X dní před splatností šablony
- Propojit s Web Push (TODO-030)

### TODO-016 · Vylepšení mobilního zobrazení **(Session 2 Střední)**
- Editor importu na mobilu je těžko použitelný
- Dvousloupcový layout → jednosloupcový na mobilu

### TODO-017 · Příspěvky zaměstnavatele – kategorie **(Session 2 Střední)**
- Penzijko, Edenred benefit
- Typ: `income`, `stable: false`

### TODO-018 · Hlídání cen produktů **(Session 2 Vysoká – přeřazeno)**
- Historické ceny produktů z účtenek
- Notifikace při poklesu ceny pod nastavený práh
- Nastavení v sekci Nastavení → Notifikace
- **Pozn.:** Částečně řešeno ve Workeru (`type: 'price_alert'`), viz `architecture.md` sekce 7

### TODO-047 · Nákupní seznam – průzkum a dokumentace funkce **(konsolidace 2026-04-16)**
- **Soubor:** `nakup.js`
- **Problém:** Feature existuje od Session 3 (viz `architecture.md`), ale uživatel si nepamatuje, co přesně dělá, jak funguje a zda je plně implementovaná
- **Původní záměr (Session 2 Vysoká):**
  - Přidat stránku Nákupní seznam do menu
  - Našeptávač produktů z Firebase (`community/products/`)
  - Data se sbírají z analýzy účtenek (receipts)
  - Komunitní – čím více uživatelů, tím lepší databáze
- **Akce:**
  1. Otevřít `nakup.js` a projít kód – co reálně funkce umí?
  2. Projít UI v aplikaci – najít Nákupní seznam v menu a otestovat workflow
  3. Porovnat s původním záměrem (viz výše)
  4. Dokumentovat aktuální stav do `architecture.md`
  5. Rozhodnout, zda je feature kompletní, nebo potřebuje dokončit

### TODO-048 · COICOP – úprava a vylepšení **(konsolidace 2026-04-16)**
- **Problém:** Předchozí opravy COICOP enginu se uživateli nelíbí – potřeba přepracovat
- **Dotčené části:**
  - COICOP mapping engine (`receipts.js`)
  - Komunitní přehled – **upravit vzhled progres baru**
  - Keyword engine a auto-učení
- **Akce:**
  1. Projít aktuální COICOP implementaci a identifikovat konkrétní problémy
  2. Upravit vzhled progres baru u Komunitního přehledu (samostatný UX úkol)
  3. Zvážit rework mapping logiky, pokud aktuální přístup nevyhovuje
- **🔗 Cross-reference:** ADR-005 v `decisions.md` (COICOP jako globální klasifikace), `bugs.md` OPEN-017 (COICOP trend záložka prázdná), OPEN-018 (keyword engine diakritika)
- **Priorita:** Střední – ovlivňuje UX hlavní funkce aplikace

### TODO-052 · ~~Opravit GitHub Pages~~ ✅ DOKONČENO S6 **(Session 5, 🟡 P2)**
- **URL:** `https://bcmilda.github.io/financeflow/`
- **Problém:** Stránka se nenačte. GitHub Pages je zapnuté (branch: `main`), ale web neběží. Stejný problém s `lepsi-uver.html`.
- **Možné příčiny:**
  - Chybí Service Worker (`sw.js`) pro SPA routing na GitHub Pages
  - Firebase Auth nepovoluje `bcmilda.github.io` jako authorized domain
  - Soubory na `main` větvi nejsou aktuální (chybí merge z `dev`)
- **Akce:** Deploy Worker v5 + Firebase Auth domain.
- **(Session 6 update):** ✅ VYŘEŠENO – GH Pages funguje z větve `dev`. Firebase Auth domain přidána. Worker v5 nasazen s CORS.
- **🔗 Cross-reference:** `bugs.md` OPEN-023, OPEN-024, OPEN-025

### TODO-053 · ~~Přidat `bcmilda.github.io` do Firebase Auth~~ ✅ DOKONČENO S6 **(Session 5, 🟡 P2)**
- **Problém:** Pokud `bcmilda.github.io` není v Firebase Console → Authentication → Settings → Authorized domains, Google Sign-In z GitHub Pages nebude fungovat.
- **Akce:** Firebase Console → Authentication → Settings → Authorized domains.
- **(Session 6 update):** ✅ VYŘEŠENO – Doména přidána.

### TODO-068 · Bubble chart – bubliny pod přepínací lištu **(Session 7.1, 🟡 P2)**
- **Sekce:** Dashboard → Bubble chart záložka A (Cluster)
- **Problém:** Bubliny zasahují do prostoru přepínací lišty záložek — vizuální překryv.
- **Root cause:** `POS` array y hodnoty nekontrolují horní limit; `viewBox` H nedostatečná.
- **🔗 Cross-reference:** `bugs.md` OPEN-027, ADR-037

### TODO-069 · Bubble chart – Gradient varianta bez sdílených dat **(Session 7.1, 🟡 P2)**
- **Sekce:** Dashboard → Bubble chart záložka C (Gradient)
- **Problém:** Při reálných datech je `SHARED_NAMES` prázdná → záložka C nevykresluje nic.
- **Root cause:** Chybí fallback UI nebo demo mode pro případ prázdných sdílených subkategorií.
- **🔗 Cross-reference:** `bugs.md` OPEN-028, ADR-037


---

## 🔴 P1 – NOVÉ ÚKOLY Session 8

### TODO-075 · AI Rate Limiting – implementace ADR-041 **(Session 8, 🔴 P1)**
- **Popis:** Worker + Firebase Admin SDK + `ai-limits.js` + UI v Settings + Admin karta. Bez toho je Worker otevřený pro zneužití.
- **Stav:** ADR-041 schválen, implementace čeká na Firebase Admin SDK v Cloudflare Worker (JWT auth přes REST API).
- **🔗 Cross-reference:** `decisions.md` ADR-041

### TODO-076 · Bubble chart – kompletní přepracování pozicování **(Session 8, 🔴 P1)**
- **Popis:** SVG přetékání bublin není opraveno ani po FIX-072. Přepsat na force-directed layout nebo relativní % souřadnice s clip-path.
- **Stav:** Otevřeno — vizuálně nepoužitelné.
- **🔗 Cross-reference:** `bugs.md` OPEN-031, FIX-072

---

## 🟡 P2 – NOVÉ ÚKOLY Session 8

### TODO-072 · Finanční kategorie příjmů – váhy a stable flag **(Session 8, 🟡 P2)**
- **Popis:** Definovat příjmové kategorie s váhami stability: zaměstnání > brigáda > OSVČ > investice > cashback > dary. Přidat UI pro `stable:true` v nastavení kategorií.
- **Stav:** Odloženo – po doladění scoring systému.
- **Závisí na:** Konfigurace tabulek ze `FinanceFlow_Scoring_Konfigurace.xlsx`

### TODO-073 · Donate / Stripe – Premium subscription **(Session 8, 🟡 P2)**
- **Popis:** Vytvořit Stripe Subscription produkty (99 Kč/měs, 999 Kč/rok) a vyplnit Payment Link konstanty v `donate.js`.
- **Stav:** Infrastruktura připravena (`donate.js`), Payment Links nevyplněny.
- **Soubory:** `donate.js` – konstanty `PREMIUM_MONTHLY_LINK_*`, `PREMIUM_YEARLY_LINK_*`
- **🔗 Cross-reference:** `bugs.md` OPEN-033, FIX-065

### ~~TODO-074~~ · ~~Detektor úspor – přepracování~~ ✅ HOTOVO S8 (v6.58–v6.65) **(Session 8)**
- 1 transakce = 1 nález, datum v labelu, odstraněna hranice 50 Kč.
- **🔗 Cross-reference:** FIX-059, FIX-066

### TODO-077 · Krátkodobý pohled ve Finančním obrazu **(Session 8, 🟡 P2)**
- **Popis:** Přidat srovnání s MINULÝM měsícem (ne jen s baseline) v `renderObraz()`. Finanční obraz reaguje příliš pomalu na malé změny (baseline stará 6 měsíců).
- **Stav:** Navrženo, neimplementováno.
- **🔗 Cross-reference:** FIX-077, ADR-042


---

## 🟢 P3 – NIŽŠÍ PRIORITA (příští sprinty)

### TODO-019 · Service Worker pro plný offline **(Session 4 TODO-07)**
- **Problém:** Aplikace se bez internetu vůbec nenačte (žádný SW)
- **Akce:** Service Worker s cache-first strategií pro statické assety
- **Odhad:** 2–3 dny
- **Poznámka:** S4 částečně vyřešen přes IndexedDB (`offline-sync.js`), ale to řeší jen offline data, ne offline načtení aplikace
- **(Session 5 update):** S5 explicitně zmiňuje `sw.js` jako prerekvizitu pro funkční PWA na GitHub Pages. Service Worker je potřeba nejen pro offline, ale i pro GH Pages SPA routing.

### TODO-020 · Automatizované testy – Playwright **(Session 3 P2 → Session 4 TODO-08)**
- **Stav:** Playwright nainstalován, žádné testy
- **Kritické flows:**
  - Přihlášení / odhlášení (Google)
  - Přidání výdajové transakce
  - Zobrazení dashboardu s daty
  - Grafy se renderují (canvas šířka > 0)
  - Analýza účtenky (mock Worker)
  - Offline uložení a sync
  - Predikce tabulka (bez JS chyb)

### TODO-054 · Docs složka na GitHubu **(Session 5, 🟢 P3)**
- **Problém:** Všech 11 `.md` souborů je pouze v Claude Projectu, ne v repu.
- **Akce:** Nahrát všechny konsolidované `.md` soubory do `/docs/` na `dev` větvi GitHubu.
- **Pozn.:** Repo je private — sanitizace není nutná, ale viz `SECURITY.md` pro API klíče v `.md` souborech.

### TODO-055 · Merge `dev` → `main` po testování **(Session 5, 🟢 P3)**
- **Problém:** GitHub Pages čte z `main` větve, ale práce probíhá na `dev`. Bez merge není na GH Pages nic aktuálního.
- **Akce:**
  1. Otestovat preview URL z GitHub Actions (automatický deploy na push do `dev`)
  2. Pokud vše OK → vytvořit Pull Request `dev` → `main`
  3. Merge → automatický deploy na Firebase Hosting + GitHub Pages
- **Prerekvizita pro:** TODO-052 (GitHub Pages funkčnost)

### TODO-021 · Komprese fotek v `analyzeMultiReceipt` offline větvi **(Session 4 TODO-09)**
- **Problém:** V offline větvi se konvertuje base64 → Blob ručně (atob loop). Fotky jsou již zkomprimované z `compressReceiptImage()`, ale konverze je neefektivní.
- **Akce:** Refaktorovat – ukládat Blob přímo při `addReceiptPhoto()` místo base64

### TODO-022 · Platební systém 💰 **(Konflikt mezi sessions)**
> ⚠️ **OTEVŘENÉ ROZHODNUTÍ:**
> - **(Session 1 P1)** GoPay (český provider)
> - **(Session 3 P3)** Stripe nebo Paddle (mezinárodní)
>
> Vyberte jeden – Stripe je jednodušší setup, GoPay je lepší pro CZ trh (české účty, QR platby).
- **Premium ceník:** 99 Kč/měsíc nebo 699 Kč/rok
- **Webhooky** pro aktivaci/deaktivaci Premium
- **Cíl Firebase:** `users/{uid}/premium/` – `type`, `trialUntil`, `premiumUntil`

### TODO-023 · Admin panel – správa členství **(Session 1 P1)**
- Datum registrace, typ plánu, délka předplatného
- Manuální přidělení/odebrání prémiového přístupu
- Referral propojení s affiliate systémem

### TODO-024 · Android NotificationListenerService **(Session 3 P3)**
- **Technologie:** React Native nebo Kotlin wrapper
- **Funkce:** Zachytává notifikace bank → parser → Firebase
- **Odhad:** 2–3 týdny MVP
- **🔗 Cross-reference:** `architecture.md` sekce 13 (plánovaná architektura)

### TODO-025 · Fio API napojení **(Session 1 P2)**
- Automatické stahování transakcí z Fio banky
- API token uložen v Firebase (šifrovaně)
- **Alternativa:** Open Banking (TODO-026) – univerzálnější, ale komplexnější

### TODO-026 · Open Banking API **(Session 2 Nízká)**
- PSD2 licence a certifikáty
- Automatický import transakcí ze všech bank (nejen Fio)
- Notifikace nových plateb v reálném čase
- **Poznámka:** Velmi komplexní, vyžaduje měsíce vývoje a regulatorní schválení

### TODO-027 · Google Play vydání **(Session 2 Nízká / Session 3 Q4)**
- TWA (Trusted Web Activity) wrapper
- Vývojářský účet Google Play (25 USD)
- Ikony ve všech rozlišeních
- Odkaz „Ohodnotit aplikaci" v O aplikaci

### TODO-028 · Lokalizace CS/EN/SK **(Session 1 P3 / Session 2 Nízká)**
- Infrastruktura existuje (`_settings.lang`, `PAGE_TITLES` pro vícejazyčnost)
- Chybí: přeložené texty v UI, přeložené chybové hlášky

### TODO-029 · Podpora více měn **(S1 P4 / S2 Nízká / S3 P3)**
- EUR, USD, GBP při importu
- Kurzy z ČNB API nebo ECB
- Nastavitelné směnné kurzy
- Konverze v reportech

### TODO-030 · Web Push notifikace **(S1 P4 / S2 Vysoká / S3 P3)**
Sjednoceno na P3. Typy notifikací:
- Hlídání cen (TODO-018)
- Opakované platby (TODO-015)
- Narozeniny
- Překročení měsíčního limitu kategorie
- „Dnes tě dluh stál X Kč"
- Připomínka blížící se splátky

### TODO-031 · Export CSV / PDF / XLSX report **(S1 P4 / S2 Střední / S3 P3)**
Sjednoceno na P3:
- Měsíční nebo roční přehled ke stažení
- PDF s grafem + tabulkou kategorií
- Excel (SheetJS)

### TODO-032 · Email týdenní report **(Session 3 P3)**
- Automatický souhrn příjmů/výdajů
- Cron přes Cloudflare Workers Scheduled Triggers

### TODO-033 · Automatická pravidla (auto-kategorizace) **(Session 3 P3)**
- „Shell" → Doprava/Benzín, „Albert" → Jídlo/Supermarket
- UI pro správu pravidel v nastavení

### TODO-034 · Komunita – průměry výdajů **(S2 Nápady / S3 P3)**
- Anonymní srovnání s průměrem podobných domácností
- Firebase `/community/` struktura připravena

### TODO-035 · Bundling (Vite / esbuild) **(Session 2 Nízká)**
- Sloučit 22 JS souborů do jednoho minifikovaného
- Rychlejší načítání
- **🔗 Cross-reference:** `bugs.md` OPEN-010

### TODO-036 · Přesunout COICOP / Srovnání ČR do vlastní sekce **(Session 1 P3)**
- Aktuálně v záložkách Analýzy účtenek
- Zaslouží si vlastní stránku: `page-coicop`

### TODO-037 · Podkategorie v grafech **(Session 1 P3)**
- Souhrn výdajů a Měsíční report zobrazují jen kategorie, ne podkategorie
- Drill-down kliknutím na kategorii

### TODO-038 · Porovnání cen mezi obchody **(Session 1 P3)**
- Záložka „Obchody" v analýze účtenek
- Kde je který produkt nejlevnější

### TODO-039 · Split transakce – automatický z účtenky **(Session 1 P2)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: split z účtenky na více transakcí dle kategorií (addReceiptAsTx).
- Po skenování účtenky → každá položka = vlastní podtransakce
- Parent = celková částka účtenky

### TODO-061 · Chord diagram – propojení kategorií **(Session 7.0, 🟢 P3)**
- **Sekce:** Statistiky nebo Report poradce
- **Popis:** Vizualizace propojení kategorií — které kategorie sdílejí subkategorie, jak jsou výdaje provázané.
- **🔗 Cross-reference:** ADR-031, `decisions.md`

### TODO-062 · Treemap v záložce 12M reportu **(Session 7.0, 🟢 P3)**
- **Sekce:** Měsíční report → záložka 12M
- **Popis:** Základ `bTreemap()` je hotový v `ui.js`. Potřeba napojit na data 12M.
- **🔗 Cross-reference:** ADR-030


---

## 🔵 P4 – NICE TO HAVE

### TODO-040 · Vlastní doména **(Session 2 Střední – posunuto na P4)**
- Místo `financeflow-a249c.web.app`
- Potřeba pro Google Play a Privacy Policy URL

### TODO-041 · Světlý/tmavý motiv **(Session 1 P4)**
- **Stav:** ✅ Částečně hotovo (existuje `applyTheme()`), ale viz `bugs.md` OPEN-020 (Auto téma)

### TODO-042 · Více měn v jedné peněžence + auto kurz **(Session 1 P4)**
- Různé peněženky v různých měnách
- Automatický kurz z ECB API
- **Souvisí s TODO-029** (globální podpora měn)

### TODO-043 · Sdílení přehledu – read-only link bez přihlášení **(Session 1 P4)**

### TODO-044 · Google Pay notifikace **(Session 2 Nízká)**
- Automatický import plateb z Google Pay
- Propojení přes Intent / API

### TODO-045 · ~~Verze v „O aplikaci" sekci~~ ✅ HOTOVO **(Session 4 TODO-06)**
- **Problém:** Verze v „O aplikaci" dashboardu ukazovala v6.35 zatímco Admin panel měl v6.45 – nesoulad
- **Stav:** ✅ Vyřešeno Memory Rules pro Claude Code (potvrzeno uživatelem)

### TODO-046 · Offline mode – explicitní indikátor **(S1 P2 / S2 Nízká)**
Indikátor stavu připojení v UI. Částečně hotové (offline badge pro pending účtenky).

### TODO-070 · Tooltip při hover na bublinu **(Session 7.1, 🔵 P4)**
- **(Session 10) ✅ HOTOVO** – ověřeno v kódu: tooltip na bublinách (bTip).
- **Sekce:** Dashboard → Bubble chart
- **Popis:** Při najetí na bublinu zobrazit tooltip s názvem kategorie a sumou. Prototyp existuje v `ff-grafy-final.html`.
- **🔗 Cross-reference:** `architecture.md` sekce 16

### TODO-071 · ~~Progres schema finančního zdraví v reportu~~ ✅ VYŘEŠENO **(Session 7.1, 2026-05-19)**
- **(2026-05-19 update):** ✅ VYŘEŠENO – `advisor.js` implementuje `renderHealthProgressSchema(data)` + `drawHealthRing(canvasId, score, size)`. Nová sekce "🏥 Finanční zdraví – průběh měsíců" v reportu poradce. Kruhy: 3M=80px, 6M=64px, 12M=52px. `advisorMonthScore(inc, exp, D)` počítá reálné skóre.
- **🔗 Cross-reference:** `features.md`, `architecture.md` sekce 3 (advisor.js)


---

## 💡 NÁPADY (nezavázané, bez prioritizace)

### Gamifikace a engagement
- Gamifikace: „Tento měsíc jsi ušetřil X Kč oproti průměru 🎉" **(S1)**
- Odznaky za dosažení cílů spoření **(S2)**
- Odznaky za finanční cíle **(S3)**

### AI / Automation
- AI měsíční report: Claude automaticky shrne měsíc a navrhne úspory **(S1)**
- Chatbot pro rychlé přidání transakce hlasem **(S2)**
- Hlasové zadávání transakcí – Web Speech API **(S3)**
- OCR pro papírové výpisy (foto → transakce) **(S3)**

### Integrace
- Google Sheets export **(S1)**
- Google Calendar – narozeniny, výdaje **(S3)**
- Heureka/Alza – sledování cen přání **(S2)**
- Investiční portfolio tracker (propojení s brokerem) **(S3)**

### UX
- Kategorie s „limitem" – barevné upozornění při překročení **(S1)**
- Darkpattern detektor – upozornění na automaticky obnovující se předplatná **(S1)**
- Rodinný rozpočet s cílovými částkami per kategorie **(S2)**
- QR kód pro sdílení přístupu s partnerem **(S2)**
- Sdílení účtenky přes QR kód **(S3)**

### Mobile / Platform
- Widget pro Android (dnešní výdaje) **(S2 / S3)**
- Multi-user household (více než 2 lidé) **(S3)**
- Podpora pro Slovensko (EUR, IBAN) **(S3)** — **souvisí s TODO-028** (lokalizace SK)

### Advanced financial
- Daňové přiznání – přehled příjmů z podnikání **(S3)**
- Srovnání s průměrem podobné domácnosti (anonymní) **(S2)** — **souvisí s TODO-034**

---

## ✅ DOKONČENO (historicky napříč sessions)

### V Session 3 (v6.35 → v6.41)
- ✅ Nastavení (téma, PIN logika, export)
- ✅ Sdílení dat s partnerem
- ✅ SMS import (debug textové pole)
- ✅ Duplikáty (Jaro-Winkler)
- ⚠️ Nákupní seznam (`nakup.js`) — **nutno ověřit funkčnost** (viz TODO-047)
- ✅ Kalendář (`kalendar.js`)
- ✅ Predikce v2
- ✅ Resend email integrace (Worker)

### V Session 4 (v6.41 → v6.44)
- ✅ BUG-01 Save bar nezmizí (`premium.js`)
- ✅ BUG-02 Auto téma – ⚠️ reopened (viz `bugs.md` OPEN-020)
- ✅ BUG-03 Permission denied v Admin (`admin.js` → REST API)
- ✅ BUG-04 Prázdné grafy – ⚠️ reopened, vyřešeno S5+S6
- ✅ BUG-05 Resend API klíč rotace – vyřešeno S6
- ✅ FEATURE: Offline účtenky s IndexedDB (`offline-sync.js` + `receipts.js`)
- ✅ Verzovací Memory Rules pro Claude Code
- ✅ Cache-busting hashe aktualizovány pro všechny změněné soubory
- ✅ `index.html` přejmenován na FinanceFlow v6.44

### V Session 5 (v6.44 → v6.46)
- ✅ 4 bugy grafů opraveny (infinite loop, kumulChart, HTML layout, box plot canvas) — `bugs.md` FIX-042 až FIX-045
- ✅ `.env` soubor vytvořen pro Resend API klíč (security best practice)
- ✅ Záložka **Verze** přidána do Admin panelu (changelog UI)
- ✅ GitHub Actions – automatický preview deploy na push do `dev`
- ✅ Worker v5 v repu (`cloudflare-worker/worker.js`) — deploy proběhl v S6
- ✅ Playwright soubory přesunuty do složky `Playwrite/`
- ✅ `CLAUDE.md` vytvořen – onboarding kontext pro Claude Code sessions
- ✅ `cloudflare-worker/worker.js` verzovaný v repu (ne jen v Cloudflare dashboardu)

### V Session 6 (v6.47 → v6.48)
- ✅ **TODO-001** · Firebase Rules nasazeno – chyba 403 se nevrací ✅
- ✅ **TODO-002** · Offline větev přidána do `save()` v `app.js` – ⚠️ čeká na ověření
- ✅ **TODO-003** · Email funguje – Řešení A (Resend účet ověřen), Worker v5 nasazen ✅
- ✅ **TODO-004** · Grafy potvrzeny Milanem ✅
- ✅ **TODO-007** · Sentry nasazen (async loader, DSN, setUser) – ⚠️ čeká na ověření
- ✅ **TODO-049** · Predikce opravena – `computeYearForecast()` přidána do `helpers.js` (FIX-049) ✅
- ✅ **TODO-050** · Worker v5 nasazen do Cloudflare ✅
- ✅ **TODO-051** · `RESEND_API_KEY` nastaven v Cloudflare Secrets – emaily fungují ✅
- ✅ **TODO-052** · GitHub Pages funguje z větve `dev` ✅
- ✅ **TODO-053** · `bcmilda.github.io` přidána do Firebase Auth ✅
- ✅ `index.html` aktualizován na v6.48, „O aplikaci" banner opraven (6.35 → 6.48)
- ✅ `js/admin.js` – VERZE_LOG záznam v6.48 přidán
- ✅ `docs/VERSIONING.md` – nová dokumentace pravidel verzování vytvořena
- ✅ `settings.js` – rekurzivní `applySettings()` opraven znovu (FIX-048, reopen FIX-035)


### V Session 7.0 (v6.49)
- ✅ **TODO-056** · Plány a cíle – progress bar, deadline, goal_deposits ✅
- ✅ **TODO-057** · Měsíční report – záložky 7D/1M/3M/6M/12M/Poradce přidány (UI) ✅
- ✅ **TODO-058** · Budoucí platby – `budouci.js`, horizont 30–365 dní ✅
- ✅ **TODO-059** · Report poradce + Finanční aktiva – `advisor.js` + `assets.js` ✅
- ✅ **TODO-060** · Bubble chart 4 varianty – nahrazuje donut v dashboardu ✅
- ✅ **TODO-005** · Dělení PDF – pdf.js 3.11.174, chunking 15 stránek/dávka ✅
- ✅ Firebase Rules referrals + referral_clicks opraveny (FIX-051) ✅

### V Session 7.1 (v6.49–v6.50)
- ✅ **TODO-063** · Bank sekce – NaN/0 při prázdném měsíci opraveno ✅
- ✅ **TODO-064** · O aplikaci banner – hardcoded verze aktualizována ✅
- ✅ **TODO-065** · helpers.js – `getTxByRange()`, `getMonthsInRange()` přidány ✅
- ✅ **TODO-066** · PDF JSON parsing – `indexOf('{')` + `lastIndexOf('}')` (FIX-052) ✅
- ✅ **computeAssetsNetWorth** kolize s `computeNetWorth` opravena (FIX-053) ✅


### V Session 8 (v6.51 → v6.65)
- ✅ **TODO-023** · Admin panel – správa členství nasazena (⏳ čeká na test s reálným uživatelem)
- ✅ **TODO-074** · Detektor úspor přepracován – datum v labelu, 1 nález/transakce, bez hranice 50 Kč
- ✅ **TODO-005** · PDF import – 72/72 transakcí, Import Editor funkční (FIX-067, FIX-068)
- ✅ FIX-054–078 nasazeny (25 oprav napříč v6.51–v6.65) – viz `bugs.md` sekce Session 8
- ✅ Scoring v2 nasazen – `computeFinancialScore()` přepracován na 4 nezávislé složky (ADR-043)
- ✅ isBalancing flag – KB EUR vyrovnávací transakce správně vyloučeny ze součtů
- ✅ Import Editor – nový modal, 4 barevné úrovně duplikátů, nové scoring (FIX-070, FIX-074)
- ⏳ Offline sync (FIX-057, FIX-058) – nasazeno, netestováno
- ⏳ Stripe Payment Links (TODO-073) – infrastruktura připravena, konstanty nevyplněny


### V Session 9 (v6.74 → v7.05)
- ✅ **TODO-006** · Globální error handler – window.error + unhandledrejection → banner (`app.js`, `index.html`)
- ✅ **TODO-008** · Validace JSON z AI – `validateReceiptJSON()` + `validateAiCatJSON()` (`receipts.js`, `ai.js`)
- ✅ **TODO-014** · AI pamatuje mapování kategorií – `normalizeMappingKey`, `loadCategoryMappings`, `saveCategoryMapping`, `lookupCategoryMapping` (`app.js`, `ai.js`, `import.js`, `receipts.js`)
- ✅ **TODO-015** · In-app notifikace nadcházejících plateb – badge nav, slide-up panel, snooze (`ui.js`)
- ✅ **TODO-079** · Adopce kategorií v admin panelu – tabulka využití, top podkategorie, custom badge (`admin.js`)
- ✅ **TODO-081** · Admin COICOP přiřazení vlastním kategoriím – `assignCoicop()` propíše do Firebase všem uživatelům (`admin.js`)
- ✅ **TODO-082** · COICOP agregáty + komunitní přehled – `computeCoicopAggregates()`, `uploadCoicopToFirebase()`, záložka COICOP v komunitním přehledu (`helpers.js`, `admin.js`)
- ✅ **TODO-084** · Cena/kg tracking – `extractUnit()`, `pricePerUnit` (`receipts.js`, v6.98)
- ✅ **TODO-085** · Shrinkflation detektor – badge 🔻, weightChange < -2% (`receipts.js`, v6.98)
- ✅ **TODO-086** · Doporučené přiřazení z importu – 🤖 badge, `acceptAllSuggestions`, admin záložka (`import.js`, v7.03)
- ✅ **TODO-087** · Detektor úspor – vzorce chování A/B/C/D propojeny s účtenkami (`projects.js`, v7.05)
- ✅ **TODO-080** (částečně) · Aktualizace grafů po podkategoriích – stats.js category breakdown + projects.js health rows

### Mimo sessions (pravděpodobně dokončeno)
- ✅ COICOP auto-učení → Firebase (`coicop_corrections/{uid}/{kw}`)
- ✅ PIN obrazovka – funguje (potvrzeno uživatelem v `bugs.md`)
- ✅ Privacy Policy + Podmínky **(Session 2)**
- ✅ Editor duplikátů při importu **(Session 2)**
- ✅ Modulární JS architektura **(Session 2 – viz `decisions.md` ADR-001b)**
- ✅ Firebase Hosting **(Session 2 – viz `decisions.md` ADR-011)**

---

## 📅 ROADMAP – konsolidace verzí a kvartálů

### Verze-level (Session 3 zdroj + aktualizace)

| Verze | Stav | Obsah |
|---|---|---|
| v6.35 | ✅ Hotovo | Nastavení, Sdílení, SMS import, Duplikáty, Nákupní seznam |
| v6.38–6.40 | ✅ Hotovo | Opravy bugů (grafy pokus #1, DTI, predikce, kontaktní formulář) |
| v6.41 | ✅ Hotovo | Kalendář, Predikce v2, Resend email, PIN logika |
| v6.42 | 🔄 Plánované | EmailJS (TODO-003), Box plot přesun (TODO-009), Landing page (TODO-010) |
| v6.43–6.44 | ✅ Hotovo | Offline IndexedDB, Session 4 opravy |
| v6.45 | ✅ Hotovo **(S5)** | 4 opravy grafů (FIX-042–045), GitHub Actions, Worker v5 v repu, `.env`, CLAUDE.md |
| v6.46 | ✅ Hotovo **(S5→S6)** | Predikce fix, Worker deploy, RESEND key, GitHub Pages |
| v6.47 | ✅ Hotovo **(S6)** | Firebase Rules, email fix, Predikce `computeYearForecast`, settings rekurze |
| v6.48 | ✅ Hotovo **(S6)** | Sentry monitoring, offline transakce `save()`, O aplikaci banner, VERZE_LOG |
| v6.49 | ✅ Hotovo **(S7.0)** | Plány a cíle, Budoucí platby, Advisor+Aktiva, Bubble chart 4 varianty, PDF chunking |
| v6.50 | ✅ Hotovo **(S7.1)** | computeAssetsNetWorth fix, Bank NaN fix, PDF JSON parsing fix, helpers funkce |
| v6.51–v6.65 | ✅ Hotovo **(S8)** | Scoring v2, PDF fix, Import Editor, Admin členství, Detektor úspor, isBalancing |
| v6.66–v6.73 | ✅ Hotovo **(S8 dodatek)** | Meziversze Session 8 (nedokumentovány) |
| v6.74–v6.99 | ✅ Hotovo **(S9)** | COICOP systém, categoryMappings, itemStats, error handler, shrinkflation, affiliate sdílení, modal transakce |
| v7.03–v7.05 | ✅ Hotovo **(S9 dodatek)** | Import doporučení, COMMUNITY_MONTH_KEY fix, Detektor úspor vzorce |
| v10.84–v10.92 | ✅ | Opravy Obrazu a účtenek, slevy, obecné názvy, mobil, escapování adminu |
| v10.93–v11.00 | ✅ | Oficiální inflace z DataStatu, souhlas s e-maily, GDPR přehled, Play režim |
| v11.01–v11.04 | ✅ | Archiv dokladů (R2), jednotná normalizace, Mapa položek (admin) |
| v11.05+       | 🔜 | Mapa položek F3 (osobní), karty útraty v Reportu, vydání do Google Play |
| v7.06+ | 🔄 Plánované | AI Rate Limiting (TODO-075), Bubble chart (TODO-076), FFR (TODO-088) |
| v6.5x | ⬜ Budoucnost | Playwright testy (TODO-020), Android NotificationListener MVP (TODO-024) |
| v6.6x | ⬜ Budoucnost | Platební systém (TODO-022) |
| v6.7x | ⬜ Budoucnost | PWA Service Worker (TODO-019), plný offline režim |
| v7.0 | ⬜ Q4 2026 | Velký redesign nebo nativní mobilní appka, veřejné spuštění |

### Kvartál-level (konsolidace S1 + S2 + S3)

```
Q2 2026 (Duben–Červen):
  ✅ Import CSV/PDF
  ✅ Editor duplikátů
  ✅ Modulární JS
  ✅ Firebase Hosting
  ✅ Privacy Policy + Podmínky
  ✅ Nákupní seznam
  ✅ IndexedDB offline (účtenky)
  ✅ Grafy opraveny (S5, v6.45)
  ✅ GitHub Actions (S5)
  ✅ Worker v5 nasazen (S6)
  ✅ RESEND_API_KEY nastaven (S6)
  ✅ Firebase Rules admin (S6)
  ✅ Email funguje – premium.js opraven (S6)
  ✅ Predikce opravena – computeYearForecast (S6)
  ✅ GitHub Pages funguje (S6)
  ✅ Sentry nasazen (S6, ověřit)
  ✅ Offline transakce implementovány (S6, ověřit)
  🔄 Nové kategorie (TODO-012)
  🔄 Hlídání cen (TODO-018)
  🔄 Ověření Sentry (TODO-007)
  🔄 Ověření offline transakcí (TODO-002)
  ✅ Bubble chart + nové sekce S7.0
  ✅ PDF chunking (S7.0)
  ⚠️ Plány záložka (TODO-072)
  ⚠️ Report přepočet (TODO-067)

Q3 2026 (Červenec–Září):
  ⬜ Playwright testy (TODO-020)
  ⬜ Android NotificationListener MVP (TODO-024)
  ⬜ Platební systém (TODO-022)
  ⬜ Google Play vydání (TODO-027)
  ⬜ Vlastní doména (TODO-040)
  ⬜ AI mapování kategorií (TODO-014)
  ⬜ Sentry monitoring (TODO-007)
  ⬜ Service Worker (TODO-019)

Q4 2026 (Říjen–Prosinec):
  ⬜ Lokalizace EN/SK (TODO-028)
  ⬜ Podpora více měn (TODO-029)
  ⬜ Web Push notifikace (TODO-030)
  ⬜ PDF/XLSX export (TODO-031)
  ⬜ Open Banking (pokud reálné, TODO-026)
  ⬜ Bundling Vite/esbuild (TODO-035)
  ⬜ v7.0 velký milestone / veřejné spuštění
```

---

## 📏 Versioning pravidla (převzato z `decisions.md`)

```
Bug fix / malý tweak  → +0.01
Nová feature          → +0.01 (od v6.11)
Velký milestone       → +1.00  (např. v7.0 = publikace aplikace)
```

Viz `decisions.md` sekce 5.2 a `doc/VERSIONING.md` pro kompletní pravidla versioningu a commit workflow.

Při každé změně verze aktualizovat: `<title>`, sidebar logo, „O aplikaci“ banner, cache-busting hashé, VERZE_LOG v `admin.js`.

---

## Nové úkoly Session 10 (TODO-094 až 099)

### TODO-094 · ČSÚ data na úrovni skupin a tříd **(Session 10, 🟡 P2)**
- **Popis:** Komunitní srovnání má 13 oddílů COICOP; doplnit ČSÚ referenční hodnoty i pro skupiny/třídy (úroveň 2 a 3 stromu).
- **Stav:** ❌ Otevřené, čeká na data ČSÚ.

### TODO-095 · Mapování vlastních kategorií na COICOP 1:1 **(Session 10, 🟡 P2)**
- **Popis:** ~11 % výdajů nezařazeno do COICOP. Doplnit mapování zbývajících kategorií.
- **Stav:** ❌ Otevřené.

### TODO-096 · Plný rodinný souhrn – zápis do sdílené DB **(Session 10, 💡)**
- **Popis:** Rodinný souhrn je nyní read-only (čte partnerData). Zvážit sdílenou agregaci se zápisem.
- **Stav:** 💡 Návrh (ADR-051 read-only model).

### TODO-097 · Stripe Payment Links + Premium zámky **(Session 10, 🔴 P1)**
- **Popis:** Aktivace plateb. Návod hotov (STRIPE_SETUP_navod.md, ADR-053).
- **Stav:** 🔴 BLOKOVÁNO – Milan nemá IČO/OSVČ. Pro donate zvážit Ko-fi/QR. Čeká na URL Payment Links.

### TODO-098 · Lineární trend predikce + IQR outliery **(Session 10, 🟡 P2)**
- **Popis:** Vylepšení predikce nad klouzavý průměr × sezóna. ADR-052.
- **Stav:** 📋 Návrh, k implementaci.

### TODO-099 · Spending Pace – druhý měsíc dat **(Session 10, 🟢 P3)**
- **Popis:** Graf Spending Pace hotov (v7.31), plný efekt až s 2+ měsíci historie.
- **Stav:** ✅ Graf hotov, čeká na data.

### TODO-062 · Treemap v 12M reportu **(aktualizace stavu Session 10)**
- **Stav:** 🟡 ČÁSTEČNĚ – Treemap funguje na dashboardu (`renderDashTreemap`), v 12M reportu zatím ne. Rozhodnutí Milana: ponechat částečně.

*Konsolidováno: 2026-04-23 | Doplněno S6: 2026-05-15 | Session 7.0+7.1 patch: 2026-05-15 | Sessions: 1 → 10 | Poslední update: Session 10, 2026-06-01 | Autor: Milan Migdal*
*Poznámka ke konsolidaci: `todo_consolidated_s6_v2.md` jako základ + aplikace `patch-session7-COMBINED(1).md`. TODO-049/050 uzavřeny jako S6 ✅. TODO-056–066 přidány jako S7 hotové. TODO-061/062/067–072 přidány jako S7 otevřené.*
*Poznámka ke konsolidaci: `todo_s6.md` jako základ — nejkomplexnější S6 verze (správně uzavřené TODO, Překryvy N–T, Roadmap v6.45–6.48). Doplněno: přesnější TL;DR P1 počet, Session 4 update u TODO-003, conflict note u TODO-004, detailní TODO-002 offline flow (SESSION_SUMMARY S6), dvoupokusová histoire Sentry (SESSION_SUMMARY S6), Dokončeno S5+S6 sekce. Vše označeno `(Merge S1-5)` / `(Session Summary S6)`.*


---

## Session 11 – nové a aktualizované TODO (v7.50 → v7.69)

### TODO-111 · Google Analytics 4 ✅ HOTOVO **(Session 11)**
- **Implementováno:** v7.63
- **Řešení:** Tag G-F2Z8DK4RR0, landing i app, anonymize_ip, page_view tracking v showPage().

### TODO-117 · Slevy z účtenek → propojení s Nákupním seznamem 🟡 P2 **(Session 11)**
- **Popis:** Položka s `discount > 0` → fuzzy match s `nakupList` katalogem → zapsat `catalog/items/{key}.lastDiscount: {date, store, pct, saved}` → push notifikace „X byl v akci −Y% v Z obchodě".
- **Příprava:** Pole `discount` přidáno do AI promptu (worker.js) a datového modelu. Základ pro propojení je hotov.
- **Zbývá:** Fuzzy matching logika + katalog lastDiscount + push trigger.
- **Priorita:** 🟡 Střední
- **Stav:** ⏳ Čeká

### TODO-118 · „Upravit split" UI button 🟢 P3 **(Session 11)**
- **Popis:** Po splitu transakce na children nelze split znovu upravit (změnit kategorie, částky) bez mazání children. Potřeba tlačítka „Upravit split" které otevře split modal s existujícími children načtenými k editaci.
- **Priorita:** 🟢 Nízká
- **Stav:** ⏳ Čeká

### TODO-119 · Push notifikace na mobil 🔴 P1 **(Session 11)**
- **Popis:** Push notifikace se zobrazují jen v aplikaci jako in-app zprávy, ale NE jako systémové notifikace telefonu (push okénko jako bankovní app). Subscription v RTDB existuje pouze z Firefox/Windows PC.
- **Diagnostika:**
  1. Ověřit `push_subs/` v Firebase RTDB – je tam mobile endpoint? (Chrome: `fcm.googleapis.com`, Firefox: `updates.push.services.mozilla.com`)
  2. Ověřit VAPID klíče v Cloudflare Worker Settings → Variables (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`)
  3. Na mobilu: appka → Oznámení → toggle push → systémový dialog „Povolit notifikace"?
  4. Ověřit cron trigger v Cloudflare: `0 */6 * * *`
- **Technická note:** Náš systém = VAPID přímo (Cloudflare Worker), NE Firebase Cloud Messaging. Firebase FCM Web Push Certificates nejsou potřeba.
- **Priorita:** 🔴 Kritická (uživatel čeká na push)
- **Stav:** 🔴 Otevřené

### TODO-120 · ~~Sjednotit affiliate + partner odkaz~~ ✅ HOTOVO **(Session 11)**
- **Implementováno:** v7.68 (ADR-058)
- **Řešení:** Jeden `?ref=KÓD` odkaz, `checkIncomingRef()` dělá affiliate + partner pairing.

### TODO-121 · GDPR Cookie Consent Mode pro GA4 🟢 P3 **(Session 11)**
- **Popis:** GA4 běží bez cookie consent banneru. Pro EU/ČR uživatele je doporučeno implementovat Consent Mode v2 (defaultně denied, update po souhlasu).
- **Priorita:** 🟢 Nízká (aktuální implementace anonymize_ip je minimální soulad)
- **Stav:** ⏳ Čeká

### TODO-093 (update) · Anti-flicker _dataSig + render architektura **(Session 11)**
- **Update:** `save()` vždy nastavuje `_renderForce = true`. `_dataSig()` rozšířen o wallet balances (wsum), goals saved+target (gsum), tagy+subcat délka (tsum). Viz FIX-124.

### Stav otevřených TODO po Session 11

| Priorita | TODO | Popis | Stav |
|---|---|---|---|
| 🔴 P1 | TODO-119 | Push notifikace na mobil | 🔴 Otevřené |
| 🔴 P1 | TODO-075 | AI Rate Limiting (ADR-041) | ⏳ Design hotov, impl. čeká |
| 🔴 P1 | TODO-144 | Základní měna uživatele + přepočty (S14) | ⏳ Otevřeno |
| 🟡 P2 | TODO-145 | Duplicity respektují měnu (S14) | ⏳ Otevřeno |
| 🟡 P2 | TODO-146 | Denní sumář v základní měně (S14) | ⏳ Otevřeno |
| 🟡 P2 | TODO-117 | Slevy → Nákupní seznam | ⏳ Základ hotov |
| 🟡 P2 | TODO-113 | Google Play TWA wrapper | ⏳ Package ready |
| 🟡 P2 | TODO-073 | Stripe payment activation | ⏳ Čeká na živnost |
| 🟢 P3 | TODO-118 | Upravit split UI | ⏳ Čeká |
| ✅ | TODO-121 | GDPR Cookie Consent | ✅ DONE S14 |
| 🟢 P3 | TODO-110 | Rodinné finance owner per-tx | ⏳ Čeká |

---

*Aktualizace Session 11: 2026-06-09 | TODO-117–121*

---

# SESSION 12.1 (v7.70 -> v7.94)

- **TODO-122** ✅ · Admin výkon Krok 1 (v7.77): adminFetchUserCategories shallow+per-uid (pool 8), 4 loadery přepsány.
- **TODO-123** · score-engine.js dle ADR-060 (config hotový, vyjasnit 290 vs 295 b).
- **TODO-124** · měna v transakci (dědit z peněženky currency + přepočet na CZK). Nabídka měn rozšířena (v7.92, 14 měn), zbývá přepočet kurzem.
- **TODO-125** · SVG grafy dávka 2.
- **TODO-126–128** · drobné UI doladění predikce/dashboard (částečně řešeno v7.93).
- **TODO-129** · Apple Sign In (Apple Developer Program $99/rok, odloženo na iOS publikaci).
- **TODO-130** · Cloudflare: po aktivaci ověřit SSL Full strict, Bot Fight Mode ON, e-mail MX = DNS only. ✅ ImprovMX zprovozněn (MX mx1/mx2.improvmx.com + SPF).
- **TODO-131** · Nákupní DNA rozšířit o COICOP skupiny z product-groups.json (frequent items přes productGroupLookup).
- **TODO-132** · Firebase App Check (reCAPTCHA Enterprise) – ochrana RTDB + workeru.
- **TODO-133** · Přesun jako budoucí platba z trvalého příkazu. ✅ vyřešeno v7.84 (šablona typu Přesun).
- **TODO-134** · Rate limiting Krok 2 – počítání kvót aiUsage/{uid}/{YYYY-MM} ve Firebase, vyžaduje Firebase Admin SDK v Cloudflare Workeru. Limity: Free 0 AI (jen CSV), Premium ~150 účtenek/30 importů/30 reportů/měs, Pro vyšší.
- **TODO-135** · Ceník UI Free/Premium/Pro karty (až Stripe/živnost).
- **TODO-136** · Kategorie do rozklikávacího accordionu (stránka dlouhá).

---

---

*Aktualizace Session 12.1: 2026-06-14 | v7.70 → v7.94 | FIX-129-146, TODO-122-136, ADR-060-064*


---

## Session 13 (v8.10 -> v8.24)

### TODO-137 - Cookie/consent UI pro analyticka data (planovano)
Prepinac Povolit analyticka data (GA4) v appce - nezbytna data vzdy zapnuta, marketingove vynechat (zadne reklamy). GA4 v app.html bezi bezpodminecne - musi poslouchat souhlas. Dulezite pro GDPR.

### TODO-138 - Hlidac souctu limitu kategorii (open)
Zadny cenovy/souctovy hlidac u healthPct - uzivatel muze nastavit soucet limitu pres 100 % a nic ho nezastavi. Navrh: upozorneni pri prekroceni 100 % prijmu + volitelny rozpoctovy strop.

### TODO-139 - Doporucene limity v checklistu (open)
Tlacitko Nastavit doporucene limity pro nove uzivatele - predvyplni rozumne healthPct (bydleni 25 %, jidlo 15 %, doprava 10 %).

### TODO-140 - Checklist pokyn nastav limit kategorie (open)
Po pridani transakce do kategorie bez limitu nabidnout nastaveni limitu (promyslet umisteni).

### TODO-141 - Kategorie typu presun pro sporeni/investice/fondy (open)
Sporeni jako type:expense se pocita do vydaju (expSum nevylucuje isSaving, jen transfery). Navrh: sporeni/investice/fondy jako presun, aby se nepocitaly jako spotreba. Pozor: dotkne se statistik, skore, cisteho majetku.

### TODO-142 - Plna telemetrie aktivity (open)
Pro detailni statistiku aktivity (cas v appce, prokliky, prihlaseni) je treba zacit sbirat data. Jednoduche skore z existujicich dat hotove (v8.18). Plna telemetrie = samostatna featura + souhlas.

### TODO-075 - AI Rate Limiting aktivace (kod hotovy, pending secrets)
Kod plne napsany (ADR-041), aktivni jen kdyz ma worker OBA secrets FIREBASE_SERVICE_ACCOUNT + FIREBASE_DB_URL (fail-open). Per-typ mesicni kvoty Free/Trial/Premium/Admin.

---

*Aktualizace Session 13: 2026-06-20 | TODO-137-142*


---

## v8.25-v8.27

### TODO-143 - Tabulky a grafy investic/sporeni v case (open)
Faze 3 presunu: vyvoj hodnoty v case (graf), rozpad po mesicich, pripadne propsani do realnych S.assets.

### TODO-141 - VYRESENO (v8.25)
Kategorie typu presun implementovana.

---

*Doplnek: TODO-143*


---

## Session 14 (v8.28 → v8.57)

### ✅ TODO-137 - Cookie/consent UI pro analytická data — DOKONČENO (v8.44)
Přepínač analytických cookies v Oznámení→Soukromí. GA4 consent mode (`analytics_storage denied` výchozí), grant jen při souhlasu. Cookie banner na landing page. Nezbytné uzamčeny. → FIX-172.

### ✅ TODO-141 - Kategorie typu přesun pro spoření/investice — DOKONČENO (v8.25/S13)
Viz S13. Rozvedeno v S14 o ADR-076 (propojení se skutečnými Aktivy, liq tier, baseline model).

### ✅ TODO-143 - Tabulky a grafy investic/spoření v čase — DOKONČENO (v8.49→v8.57)
ADR-076: vklady z přesunů se propisují do Finančních aktiv (podkategorie→aktivum, baseline model). Graf vývoje hodnoty v čase v historii ocenění (vklady + ruční ocenění). → ADR-076, ADR-078, FIX-160.

### ✅ TODO-131 - Nákupní DNA rozšířit o COICOP skupiny z product-groups.json — DOKONČENO (v8.37–v8.40)
`coicop.js`: `coicopSubclassTotals`, `coicopBreakdownCard`, tag filtr v nejčastěji nakupovaných položkách přes `productGroupLookup`. → FIX-170.

### TODO-144 · Měny podle nastavení uživatele (základní měna) **(S14 otevřeno, 🔴 P1)**
Zavést uživatelskou základní měnu (Milan: CZK). Hlavní pole částky = Částka + proměnná měna (Kč/EUR/GBP/USD/PLN…). Všechny součty, denní sumáře i detekce duplicit počítat v základní měně (přepočet cizích peněženek). Do převodníku (zelená částka) přidat CZK→cizí i cizí→CZK.
- **Souvisí s:** TODO-029, TODO-042, TODO-124, TODO-145, TODO-146

### TODO-145 · Duplicitní detekce ignoruje měnu **(S14 otevřeno, 🟡 P2)**
Detektor duplikátů označí 900 Kč a 900 GBP jako podobné (porovnává surovou částku bez ohledu na měnu). Po TODO-144 porovnávat v základní měně nebo s měnou peněženky.
- **🔗 Cross-reference:** TODO-144, FIX-145 (S12 detektor), OPEN-013

### TODO-146 · Denní sumář sčítá cizí měnu bez převodu **(S14 otevřeno, 🟡 P2)**
Hlavička dne v Transakcích sčítá např. 900 GBP jako 900 Kč. Řeší se v rámci TODO-144.
- **🔗 Cross-reference:** TODO-144

### TODO-147 · Graf pod tabulkou Zdražování **(S14 otevřeno, 🟢 P3)**
Interaktivní graf s osami + legendou pod tabulkou Zdražování v Nákupní DNA (cena/kg v čase).
- **🔗 Cross-reference:** TODO-084, TODO-085

### TODO-148 · Historický kurz vkladu do aktiv **(S14 otevřeno, 🟢 P3 – volitelné)**
EUR/GBP vklady do aktiv se převádějí aktuálním kurzem ČNB, ne kurzem z data vkladu. Zvážit uložení „zamčeného" kurzu k datu vkladu (data ČNB po dnech nutno doplnit).
- **🔗 Cross-reference:** ADR-076, kurzy.js

| Priorita | ID | Popis | Stav |
|---|---|---|---|
| 🔴 P1 | TODO-144 | Základní měna uživatele + přepočty všude | ⏳ Otevřeno |
| 🟡 P2 | TODO-145 | Duplicity respektují měnu | ⏳ Otevřeno |
| 🟡 P2 | TODO-146 | Denní sumář v základní měně | ⏳ Otevřeno |
| 🟢 P3 | TODO-147 | Graf Zdražování | ⏳ Otevřeno |
| 🟢 P3 | TODO-148 | Historický kurz vkladu | ⏳ Volitelné |

---

*Aktualizace Session 14: 2026-06-29 | v8.28 → v8.57 | TODO-144–148, ✅ TODO-137/141/143/131*

---

## Session 15 (2026-07-02 → 2026-07-06, v8.57 → v8.74)

> Nové a dokončené úkoly ze Session 15 (TODO-144 až TODO-159).

### TODO-144 · Měny podle základní měny uživatele ✅ DOKONČENO **(v8.58–61)**
Zafixovaný kurz (ADR-079) + zobrazovací základní měna (ADR-080).

### TODO-145 · Duplicitní detekce ignoruje měnu ✅ DOKONČENO **(v8.58)** – viz FIX-175

### TODO-146 · Denní sumář sčítá cizí měnu bez převodu ✅ DOKONČENO **(v8.58)** – viz FIX-178

### TODO-147 · Graf vývoje cen pod tabulkou Zdražování ✅ DOKONČENO **(v8.58)**
SVG interaktivní graf top 5 položek, osy Kč/ks + datum, legenda, tooltip. Soubor `receipts.js`.

### TODO-148 · Historický kurz vkladu do aktiv ✅ DOKONČENO **(v8.58)**
Vyřešeno zafixovanou `amtCZK` – vklad nese kurz z okamžiku vložení.

### TODO-149 · Přesun mezi peněženkami s různou měnou ✅ DOKONČENO **(v8.59)** – viz FIX-176

### TODO-150 · Základní měna uživatele – nastavení ✅ DOKONČENO **(v8.60–61)** – viz ADR-080

### TODO-151 · Základní měna – fáze 2 (zbývající moduly) ✅ DOKONČENO **(v8.61)**
Projekty, Dluhy, Aktiva, Banka, Kalendář, Budoucí platby, AI Poradce, Nákupní DNA, Radar, canvas grafy.

### TODO-152 · Automatické rozdělení limitů kategorií ✅ DOKONČENO **(v8.63–64)**
Modal navrhne % limity dle skutečných výdajů (3M historie) nebo ČSÚ COICOP (nováčci, obálka 80 %). Tlačítko na stránce Kategorie od v8.70.

### TODO-153 · Stripe webhook a Premium tier infrastruktura **(🟡 P2, STÁLE OTEVŘENO)**
- **Stav:** Stripe sandbox nastaven (Product 149 Kč/měs, Payment Link, Webhook endpoint na Cloudflare `/stripe-webhook`).
- **Chybí:** Implementace webhooku v `worker.js`, URL do `donate.js`, zámky `hasPremiumAccess`. Payment Link URL + `sk_test_...` + `whsec_...` + Firebase DB Secret → Cloudflare Secrets.
- **🔗 Cross-reference:** `decisions.md` ADR-053 (Stripe)

### TODO-154 · MacroDroid parser bankovních notifikací **(🟢 P3, odloženo)**
Navrženo, neimplementováno – funguje jen pro power-usery. Pro masy = TWA nativní přístup.

### TODO-155 · Rezerva vs. Aktivní spoření – oddělené vlajky ✅ DOKONČENO **(v8.70–72)**
Viz ADR-083 a ADR-084. S4 čte `isInvest` (fallback `isSaving`), S3 Rezerva započítává i napojená aktiva v sekci 🛟 Finanční rezerva.

### TODO-156 · Avalanche vs. Sněhová koule strategie splácení ✅ DOKONČENO **(v8.71, v8.74)**
- **v8.71:** Základní simulace, graf kumulativních úroků, verdikt s prvním splaceným dluhem.
- **v8.74 rozšíření:** Slider Horizont (5–30 let), graf počtu aktivních půjček v čase, tabulka toku peněz (pořadí splácení, ✅ u splacených, sloupce Avalanche vs. Koule).

### TODO-157 · Propojení Dashboard ↔ Měsíční report ✅ DOKONČENO **(v8.72, v8.74)**
- **v8.72:** Report čte živé Dashboard skóre (Cash flow/Rezerva/Spoření) jako informativní řádek.
- **v8.74:** Report Výdajové/Úsporové složky POČÍTAJÍ přes stejné Milanovy tabulky jako Dashboard (S1/S4), ne vlastní zjednodušenou logiku.

### TODO-158 · Milanovy plné bodovací tabulky do všech výpočtů ✅ DOKONČENO **(v8.73)**
Viz ADR-085. `_SCORING` + `msc_*` lookupy nahrazují všechny dřívější zjednodušené 4-skokové tabulky.

### TODO-159 · Dashboard plné škály (75/100/50/35 + Rozpočet) ✅ DOKONČENO **(v8.74)**
Dashboard Finanční skóre škáluje na plné tabulky (Cash flow 0–75, Zadluženost 0–100, Rezerva 0–50, Spoření 0–35) + NOVÁ 5. složka Rozpočet 0–50 (napojená na Měsíční report). Součet 310 b (+ bonus 30) normalizován na 0–100 pro prsten. Měsíční report zůstal 0–100.

---

*Aktualizace Session 15: 2026-07-06 | v8.57 → v8.74 | FIX-174–191 · ADR-079–085 · TODO-144–159*


---

# 📦 SESSION 16 (2026-07-07 → 2026-07-12, v8.74 → v8.90) — aktualizace 2026-07-12

> Detail: `patch-session16.md`. ID navazují na TODO-159.

## ✅ Dokončeno v S16
- **TODO-160** ✅ (v8.75) DTI/DSTI příjmová základna → 12M klouzavý průměr (`computeEffectiveIncome`, 3 konzumenti) **(Session 16)**
- **TODO-161** ✅ (v8.76) Kalendář: poznámky dnů + notify flag, týdenní/víkendové statistiky, přepínač Finanční/Pracovní **(Session 16)**
- **TODO-162** ✅ (v8.77) Dluhový stres index → 10 vážených metrik + konfigurační Excel **(Session 16)**
- **TODO-163** ✅ (v8.78) Měsíční report: zdraví kategorií jako kompaktní dlaždice (až 3 sloupce) **(Session 16)**
- **TODO-164** ✅ (v8.78) Pracovní kalendář: typy směn Ranní/Odpolední/Noční **(Session 16)**
- **TODO-165** ✅ (v8.79) Kopírování úseku směn (vzor vč. volných dnů, opakování do konce měsíce) **(Session 16)**
- **TODO-166** ✅ (v8.80→82→83) Obraz „Kam směřuju": 6M predikce (engine predictCat) — finálně graf sloupce+cashflow čára **(Session 16)**
- **TODO-167** ✅ (v8.80→82) Obraz: historie payday cyklů → tabulka 1.–5. týden s trendy **(Session 16)**
- **TODO-168** ✅ (v8.81) Grafy-Měsíční dle norem + spodní graf přestavěn na „Tempo výdajů" **(Session 16)**
- **TODO-169** ✅ (v8.81) Finanční skóre: zobrazení raw 0–310, pásma přepočítána na body **(Session 16)**
- **TODO-170** ✅ (v8.81) Dashboard checklisty: ✕ → „Skrýt", obnova přes nové LS klíče **(Session 16)**
- **TODO-171** ✅ (v8.82→84) Trend metrik: finálně Ø posl. 3 vs. předch. 3 měs. (regrese zamítnuta); Úspory → Momentum **(Session 16)**
- **TODO-172** ✅ (v8.82) Payday cykly: tabulka po týdnech, barvy vs. stejný týden předchozího cyklu, Δ výdajů **(Session 16)**
- **TODO-173** ✅ (v8.82→83) Kam směřuju: predikční data (příjem/výdaje/budoucí platby/cashflow/rezerva) **(Session 16)**
- **TODO-174** ✅ (v8.83→84→90) **DENÍK** v1→v2.1: admin-only, kniha, snímky predikcí vs. živá skutečnost, stres, payday řádek **(Session 16)**
- **TODO-175** ✅ (v8.90) Smoke-testy skóre (`tests/smoke.js`) + postupné vykreslování seznamu transakcí (chunk 120) **(Session 16)**

## 🔥 Otevřené (nové v S16)
- **TODO-176** ⏸ Názvy „Kam směřuju" (Radar = odhad konce měsíce vs. Obraz = 6M predikce) — Milan: NEpřejmenovávat, probrat později **(Session 16)**
- **TODO-177** 🔴 P1 **S18 diff-write fáze 2** (ADR-062): query čtení 12M (`orderByChild('date')` — doplnit query exporty do firebase.js), `onChildAdded/Changed/Removed` listenery, `stats/{YYYY}` agregáty pro Všechny roky. Schváleno „udělat brzy" (prevence; 0 uživatelů = nejbezpečnější okno). Worker migrace spících účtů ŠKRTNUTA. **(Session 16)**
- **TODO-178** 🟠 P2 Typografie **T3**: ~90 míst `--text3` + písmo ≤.68rem → kritickou podmnožinu (hodnoty, legendy) na #a8aec8/.72rem; po dávkách (admin 32, projects 28, debts 20) **(Session 16)**
- **TODO-179** 🟡 P3 Týdenní **push digest** („Tvůj týden: −X Kč, tempo Y %, Z dní do výplaty") — **až po TWA** **(Session 16)**
- **TODO-180** 🟡 P3 **Capacitor** do zásobníku (nativní API: push/widgety/biometrie při zachování 1 kódové základny) — až TWA narazí na limity. Plný Kotlin přepis ZAMÍTNUT (2 kódové základny pro 1 člověka). **(Session 16)**
- Stav trvajících: **TODO-153 Stripe** (čeká na Milanovy klíče), **TWA** (čeká na SHA-256 z PWABuilderu). Zamítnuto: demo data pro nové uživatele. Export dat: již existuje v Nastavení.

---

## Session 17 — nová TODO (v9.00–v9.42)

### 🔴 P1
- **TODO-193 · Report přehled — dokončení** Karta `report.js` má hotový tab Přehled (matice po sektorech) a Roky. Zbývá naplnit taby **Tento měsíc** a **Kumulace roku**, pak PDF export reportu (prémiový dojem, „pošli poradci"). Plán: `PLAN-report.md`.
- **TODO-198 · Měsíční AI review — fáze 2–4** Fáze 1 hotová (v9.34, `review.js`): hodnocení 1–5, tři pohledy, srovnání přístupů pro admina. Zbývá: (2) souhrn v Deníku — kolik Kč připadá na priority 1–2, vývoj v čase; (3) vzorce (denní doba, den v týdnu, obchod, karta vs. hotovost) + AI formulace; (4) varování při zadávání transakce v rizikovém vzorci. Plán: `TODO-198-mesicni-review.md`.

### 🟡 P2
- **TODO-182 · Bank** — graf rozšířit na 12 měsíců + promítat ručně zapsané výnosy ze Správy majetku (ne přesuny).
- **TODO-187 · Mimořádné transakce mimo statistiky** — čerpání hypotéky devastuje cashflow i predikce. Řešit přes **Projekt** (limit čerpání), transakce typu **Přesun** → nová karta „Čerpání úvěru & hypotéky".
- **TODO-190 · Budoucí platby → auto-materializace** — dnes jen projekce + poloautomat „Zaznamenat". Plná automatizace vyžaduje idempotenci (příznak `materialized`), jinak `onValue` nadělá duplikáty. Doplnit „přeskočit tento měsíc".
- **TODO-191 · Defaultní peněženky + onboarding krok** — pro nové uživatele vytvořit výchozí peněženky a typy plateb; do checklistu přidat krok „nastav výchozí peněženku a typ platby". *(U stávajících uživatelů řeší povinný výběr z v9.34.)*
- **TODO-192 · Sjednocení opakování do modalu transakce** — dnes tři nekonzistentní cesty. Plán ve 3 fázích: (1) doplnit dluhovou opakovanou splátku o den/čtvrtletně/ročně/end/auto; (2) univerzální blok opakování pro Příjem/Výdaj/Přesun → zakládá šablonu; (3) karta Šablony jako read-only přehled. **Karta Šablony zůstává** (Milan potvrdil — jinak uživatel nevidí svá opakování). Plán: `PLAN-opakovani-v2.md`.
- **TODO-194 · Položkové COICOP do komunity** — `coicopSubclassTotals` se počítá, ale používá jen lokálně. Publikovat do `community/{měsíc}/users/{uid}` → srovnání na úrovni **konkrétních produktů** („kolik za rohlíky platí ostatní"). Vyžaduje rozšíření pravidel, práh minimálního počtu uživatelů (anonymita) a GDPR zvážení.
- **TODO-195 · Přesunout Inflaci do Analýzy účtenek** — logicky patří k účtenkám (data odtud pochází), ne jako samostatná karta v Analýzách.
- **TODO-196 · Sjednocení názvů položek** — „brambory rané" / „brambury rané bal." jsou totéž. Tři vrstvy: (1) automatická normalizace + fuzzy shoda jako **návrh**; (2) uživatelské „sloučit s…" → `S.itemAliases`; (3) admin kurátor napříč komunitou. **Automatika nesmí rozhodovat** — „Rohlík 43g" vs. „Rohlík grahamový" jsou různé produkty.
- **TODO-197 · Inflace: matice položky × obchody** — řádky položky, sloupce obchody, ceny v buňkách, na konci YoY a první→poslední. Řešit stránkování / filtr top N (85 položek × 6 obchodů se nevejde).
- **TODO-199 · Checkout Session místo Payment Links** — umožní `cancel_url` (tlačítko zpět na checkoutu), předvyplnění e-mailu, slevy a A/B testy cen bez zakládání odkazů. Vyžaduje nový endpoint ve workeru.

### 🟢 P3
- **TODO-189 · Účtenková služba** — skenovat účtenky lidem za poplatek. Cesta A (bez kódu): sekundární účet → export JSON → e-mail. Cesta B: admin write do `users/{uid}` + `source:'admin_scan'` + notifikace. Nejdřív ověřit poptávku cestou A. GDPR: processor souhlas.

### ✅ Dokončeno v Session 17
- TODO-153 Stripe integrace (webhook, zakládající cena, audit plateb, Customer Portal)
- TODO-183 Ušlý zisk · TODO-184 Sezónnost · TODO-185 Inflace · TODO-186 Přesnost predikce
- TODO-188 Landing (slogany, nový ceník) · TODO-198 fáze 1

---

## Session 18 — nová TODO (v9.42–v9.78) **(2026-08-03)**

Session 18 byla rozsáhlá (36 verzí) a soustředila se na Finanční obraz v2, Měsíční report v2, Životní mapu, opravy Radaru a recenze v aplikaci. Plný changelog: `patch-session18.md`.

### 🔴 P1
- **TODO-200 · Diff-read fáze 2b — dokončit, nebo formálně zavřít.** Fáze 2 (transakce po záznamech, v9.46) je hotová a nasazená. Fáze 2b (okno 12M + agregáty `stats/{YYYY}`) byla postavena ve v9.55, ale **odstraněna ve v9.57** na Milanovo rozhodnutí — nikdy by ji nezapnul. 🔗 Souvisí s TODO-177 (Session 16).
- **TODO-211 · Predikce příjmů + kalendář „Příští měsíc"** Plán hotov (`PLAN-prijmy-pristi-mesic.md`), schváleno: nový samostatný modul (ne přílepek k `budouci.js`), Free tarif, horizont jen příští měsíc, ruční úprava odhadu, rozlišení jistý/nejistý příjem přes `stable` flag (TODO-072). Dvě tabulky (Příjmy + data, Výdaje + data). **Nezačato — čeká na příští session.**

### 🟡 P2
- **TODO-201 · Portfolio ceny** (ADR-098) — fáze 1 (ticker+qty, automatické ceny Stooq/CoinGecko) čeká na rozhodnutí Pro vs. Premium tarif.
- **TODO-202 · Report (`report.js`) — sektor = kategorie** hotovo (v9.54), ale tab „Tento měsíc" a „Kumulace roku" byly **zrušeny** (jejich obsah pokrývají Grafy→Roční a Grafy→Všechny roky, viz S18). TODO-193 tímto ve své původní podobě **zaniklo** — nahrazeno tímto záznamem.
- **TODO-203 · Radar vs. Finanční obraz — nesoulad názvu „Kam směřuju".** Dvě sekce téhož jména, různé vzorce (Radar = denní tempo, Obraz = predikční engine). Zaznamenáno už v TODO-176 (S16.11), stále neřešeno.
- **TODO-204 · Skóre 0–310 — rozsah vzorce.** Základ 50 ± 15 bodů u 4 složek dává teoretický rozsah −10 až 110. Krajní hodnoty (0 a 100) jsou „přeplněné" — dosažitelné dřív, než si je uživatel zaslouží.
- **TODO-205 · Stagnace vs. udržení dobré úrovně.** Momentum Score hlásí „Stagnuji" i uživateli, který si tři roky drží zdravé finance. Navrženo rozlišit směr od úrovně (S18).
- **TODO-206 · Sjednotit názvy skóre.** V appce žijí vedle sebe: skóre 0–100 (report), 0–310 (dashboard), 0–100 (obraz), 3 složky zdraví — matoucí bez jasného pojmenování rozdílu.
- **TODO-207 · Životní mapa — vizuální rozšíření.** Dvě varianty navržené a odsouhlasené směrem (`nahled-zivotni-mapa-varianty.html`): (A) svislé značky milníků přímo v grafech (levné, jde všude) a (B) vodorovná osa života nad finančními křivkami (nová sekce, potřebuje víc dat). Doporučeno začít A. **Nezačato.**
- **TODO-208 · Pravidelná záloha dat.** Aplikace nemá žádnou automatickou zálohu — jen jednorázová `dataBackupV1` před migrací a ruční JSON export. Pro appku s platícími zákazníky reálné riziko. Navrženo: denní/týdenní snímek do `users/{uid}/backups/{datum}` s rotací posledních 4 (S18).

### 🟢 P3
- **TODO-209 · Sekce B auditu** — 13 kandidátů na zrušení z `AUDIT_todo_bugs_s18.md`, čeká na Milanovo ověření jednotlivě.
- **TODO-210 · Google Play / TWA** — čeká na SHA-256 fingerprint z PWABuilder. Nezměněno od S9.

### ✅ Dokončeno v Session 18
- Životní mapa v Deníku: milníky + etapy (v9.45, v9.50) — TODO-203 (staré číslování, zaniklé, viz S17)
- Diff-read fáze 2: čtení po záznamech (v9.46)
- Grafy: heatmapa, matice kategorie, sloupce s průměrem, tooltipy (v9.47–9.49)
- Report přepracován na kategorie→podkategorie (v9.54)
- Finanční obraz v2: 9 sekcí, Cesta s vodopádem, Monthly/Momentum Score (v9.51, v9.69–9.73)
- Měsíční report v2: 14 sekcí (v9.58–9.68, v9.72)
- Recenze přímo v aplikaci (v9.75–9.77)
- 32 oprav FIX-220 až FIX-251 (detail: `bugs.md`)
- Kontrolní skript `tools/check_tdz.js` (acorn parser, viz `CLAUDE_SKILLS.md` SKILL 23)

---

## Session 19 (2026-08-21) — v9.79 → v9.98

> 20 verzí. Detail v `patch-session19-FINAL.md`.

### ✅ Dokončeno v Session 19

| ID | Co |
|---|---|
| **TODO-211** | 📅 **Příští měsíc** — nový modul `pristi.js` (38.), Free. Tři úrovně jistoty, přepínač kalendářní ↔ výplatní cyklus, ruční úprava i vlastní zápis řádků, průběžný zůstatek den po dni. Rollback `PRISTI_ENABLED` |
| **TODO-208** | 🛡️ **Automatické zálohy** — denní snímek do `users/{uid}/backups`, rotace na 5, obnova s pojistkou „pred-obnovou" |
| **TODO-213** | 📊 **Evidence aktivity** — `users/{uid}/activity`, přepočítané skóre, metriky a filtry v adminu |
| **TODO-214** | 💱 **Přepínač měny u transakce** + pole `t.currency` + filtr měn |
| **TODO-215** | 💱 **Kurzové ztráty** — fáze 1 sběr `fxRef`, fáze 2 výpočet a zobrazení, fáze 3 rozpad v Detektoru |
| **TODO-216** | 💶 **Vstupní pole v základní měně** — 20 polí, převod na obou stranách |
| **TODO-217** | 📁 **Karta Projektu** — čas vedle peněz, graf kumulativní útraty, srovnávač |
| **TODO-218** | 🔗 **Referral v adminu** — skutečný počet přivedených z ledgeru |
| **TODO-207/B** | 🗺️ **Osa života** v Deníku (varianta B, Milanova volba) |
| **TODO-198** | ⭐ **Měsíční review fáze 2+3** — souhrn v Deníku, vzorce |
| **TODO-212** | ⚙️ Přesuny v `getActual()` — chytrý filtr, viz ADR-100 |
| **TODO-137** | ✅ Ověřeno jako **hotové už od v8.44** — v seznamu viselo omylem |
| — | 💶 **Základní měna** — 143 míst převedeno na `fmtB()` |
| — | 🐛 FIX-252 až FIX-261 (detail v `bugs.md`) |

### 🔴 P1 — otevřené

- **TODO-219 · Zbytek základní měny.** Moduly, které `fmtB` neznají vůbec:
  `receipts.js` (35), `stats.js` (31), `report.js` (18), `premium.js` (11),
  `inflace.js` (9), `review.js` (9). Nutno po jednom — `fmt()` se používá i na
  počty, procenta a dny. `tools/smoke_mena.js` je zatím hlídá jen v opravených souborech.
- **TODO-220 · Přesuny v kategoriích typu `both`.** `isTransferTx` se záměrně nepřidal
  do `getActual()` **ani** `getHistAvg()` — přidat ho jen na jednu stranu by vyrobilo
  nový nesoulad mezi odhadem a skutečností. Řešit pro **obě funkce najednou**;
  `getActual()` má ~40 spotřebitelů → vlastní audit. (Dřívější číslo TODO-212 se
  vztahovalo k části, která je hotová.)
- **TODO-198 · fáze 4** — ⛔ **navrženo zavřít jako zamítnuté.** Varování při zadávání
  transakce přichází až **po** nákupu; způsobilo by jen nepříjemný pocit bez možnosti
  cokoli změnit. Aby mělo smysl, musela by appka mluvit **před** nákupem — to znamená
  polohové notifikace nebo PSD2, tedy jiný produkt.

### 🟡 P2

- **TODO-210 · Google Play / TWA.** Čeká na tři věci: **D-U-N-S** (ověřit, jestli ho
  OSVČ vůbec dostane — bez něj není organizační účet a bez toho není EOP),
  **SHA-256** z Play Console (⚠️ *app signing key*, ne upload key) a **čisté mobilní
  screenshoty bez reálných dat**. Rámečkovač hotový: `play/ramecek.py`.
  Rozhodnutí o předplatném: buď EOP (10 % + nativní integrace), nebo Premium
  v TWA vůbec nenabízet. Podklady v `play/TWA-postup.md`.
- **TODO-200 · Diff-read fáze 2b** — ⛔ **navrženo zavřít jako zamítnuté.** Postaveno
  a zrušeno ve v9.57, vyžadovalo Milanův zásah, přínos neprokázán.
- **TODO-221 · Rešerše aplikace.** Popis ~20 funkčních celků (Měsíční report, Finanční
  obraz, Detektor, Predikce, AI účtenky, Deník…) — co dělají, jak a podle jakých vzorců.
  Odhad 1–2 session. *Ne* popis 1 244 funkcí — ten by zastaral během jedné session.
- **TODO-201 · Portfolio ceny** — odloženo Milanem (S19).
- **TODO-222 · `check_tdz.js` — doplnit allowlist** o `getComputedStyle`, `File`,
  `Response`, `Request`, `self`. Bez toho hlásí ~55 falešných chyb.

### 🟢 P3

- **TODO-207/A · Životní mapa varianta A** — svislé značky milníků v existujících
  grafech. Levné, nezávislé na variantě B, kterou S19 dodala.
- **TODO-223 · Historické kurzy pro starší transakce.** Záznamy před v9.89 nemají `fxRef`
  a dopočítat ho zpětně nejde. Zvážit jednorázový backfill přes `/cnb?date=`.
- **TODO-224 · Připomínka kontroly skutečně stržené částky.** Až bude dost cizoměnových
  plateb, ověřit kolik jich má `amtCZK` nepřepsané. Řešením by byl import bankovního
  výpisu (PSD2).
- **TODO-209 · Sekce B auditu** — 13 kandidátů na zrušení, nezměněno od S18.

---

## Doplněno v Session 19 – po hloubkové analýze (2026-08-24)

### 🔴 P1

- **TODO-228 · Váha S2 ve finančním skóre.** Uživatel bez dluhů dostane po potvrzení
  100/100 za zadluženost, tedy **56 % celé škály**. Milan: „ano, člověk bez dluhů má
  vysoké skóre, až moc." Není to chyba správnosti, ale **vah**: S2 má 100 bodů,
  víc než cash flow (75). Zvážit snížení stropu S2, nebo rozdělení na
  „nemá dluh" (menší bonus) vs. „má dluh a zvládá ho" (plný počet).

- ~~**TODO-229 · Platnost slev v Nákupním seznamu.**~~ ✅ **HOTOVO v10.04** —
  tři stavy podle stáří ceny (do 7 dní „🎉 SLEVA", 8–30 dní „⏳ BYLA SLEVA"
  bez započítání, nad 30 dní nález zaniká) + opatrnější formulace
  „naposledy viděno v Lidlu · 18. 8. (před 6 dny)".

- **TODO-230 · Rodinné souhrny.** Viz analýza níže — sdílení dat funguje, ale
  souhrn nerozlišuje, čí je transakce, nemá grafy ani vývoj v čase a pole
  `cat.shared` slouží jen k vizuálnímu označení, ne k výpočtu.

### 🟡 P2

- **TODO-231 · Našeptávač u Transakcí** (Název, Poznámka, Tagy). Vzor existuje
  v Nákupním seznamu (`nakupShowCatalogSuggest`) i u kontaktního e-mailu.

- **TODO-232 · Administrace komunitních tagů.** Většinové hlasování + rozhodnutí
  admina u sporných položek. Dnes může jeden uživatel znehodnotit učení ostatním.
  ⚠️ **Přehodnoceno v S20:** admin panel „Item Tagy" (S9) už toto z větší části
  řeší (počty = viditelná většina, admin schvaluje/odmítá). Zjištěno navíc, že
  `window._communityTagSuggestions` — místo, kde by se komunitní tagy měly
  napovídat uživatelům — je **mrtvý kód, nikdy se nenastavuje**. Riziko z popisu
  úkolu tedy zatím nemá kudy se projevit. Detail v `bugs.md`. **Milan odložil.**

- **TODO-233 · Uživatelské menu.** Tutoriál · Moje účtenky · Uložené transakce ·
  Nastavení · Předplatné · Odhlásit.

- ~~**TODO-234 · Onboarding.**~~ ✅ **HOTOVO v10.06** (Session 20) — Krok 1 dle
  Milana: jazyk, výchozí měna, typ platby, typ peněženky, formát data,
  frekvence výplaty + den v měsíci, dotaz na půjčku/hypotéku (ano/ne → odemkne
  S2 ve skóre). Vše s možností „nastavit později". Detail v Session 20 níže.

### 🟢 P3

- **TODO-235 · Měření koeficientů Detektoru.** Sledovat, jestli po zobrazení nálezu
  ta útrata v dalších měsících klesla, a koeficienty podle toho kalibrovat.
  Dnes jsou to odhady bez opory v datech.

### ⚠️ Bezpečnost

- **Vyřešeno v S19:** `SECURITY.md` obsahovala realisticky vypadající Resend klíč
  jako „špatný příklad" a **GitHub Secret Scanning kvůli němu zablokoval push**.
  Klíč nahrazen zástupným tvarem + varování do dokumentu.
  **Milan musí klíč v Resend revokovat**, pokud byl skutečný a je v historii commitů.

---

## ⏰ ČEKÁ NA PŘÍŠTÍ SESSION — Fáze 2 opravy sdílení (FIX-274)

**Tohle připraví Claude, ne Milan.** Milan jen zkopíruje hotový
`database_rules.json` do Firebase Console — nic v kódu nehledá ani needituje.

**Kdy:** nejdřív ~týden po nasazení v10.11 (2026-08-28), aby se aktivním
účtům stihl zapsat uzel `users/{uid}/shared`.

**Co Claude udělá:**
1. V `database_rules.json` odebere z uzlu `data` část
   `|| root.child('users').child($uid).child('partners').child(auth.uid).exists()`
   → partneři pak čtou **výhradně** `shared`
2. V `app.js` (`loadPartners`) a `stats.js` (`addPartner`) odstraní dočasný
   fallback `shared → data` (bloky označené „FÁZE 1")
3. Bump verze, hashe, smoke testy jako obvykle

**Ověření před tím:** v Firebase Console se podívat, jestli aktivní účty mají
uzel `shared`. Pokud ne, fázi 2 odložit — jinak by partneři přestali vidět data.

---

## Session 20 (2026-08-28) — v10.04 → v10.05

### ✅ Dokončeno

| ID | Co |
|---|---|
| **TODO-231** | 🔍 **Našeptávač u Transakcí** — pole Název a Poznámka nabízí vlastní historii uživatele (řazeno podle četnosti). Zdroj `S.transactions`, ne katalog. Soubory: `app.html`, `ui.js`, `debts.js`. Test `tools/smoke_naseptavac.js` (8 kontrol). |
| **TODO-222** | ⚙️ (A5) `check_tdz.js` — doplněn allowlist (`getComputedStyle`, `File`, `Response`, `Request`, `self`). |
| **TODO-234** | 👋 **Onboarding krok 1** — nový modul `onboarding.js` (39.). Jazyk, výchozí měna, typ prvního účtu, typ platby, formát data, frekvence výplaty + den, dotaz na půjčku/hypotéku (zapisuje `_settings.hasDebts`, odemyká S2 ve skóre — navazuje na TODO-227). Spouští se JEN pro opravdu nového uživatele, viz ADR-116. Test `tools/smoke_onboarding.js` (8 kontrol). |
| **TODO-230 (částečně)** | 👀📈👨‍👩‍👧 **„Kdo na co utratil" + graf trendu + N členů domácnosti** — kombinovaný žebříček výdajů, graf „Rodinné saldo – trend 6 měsíců" (reuse `drawSaldoBars`), a souhrn počítající **všechny** členy (dřív tiše jen prvního partnera). Soubor `stats.js`. Test `tools/smoke_family.js` (8 kontrol). Vedlejší nálezy: **FIX-273** (partnerova cizí měna, opraveno) a **🔴 mazání dat při vypnutí sdílení** (neopraveno, viz `bugs.md`). `cat.shared` prověřeno a vyvráceno — je o COICOP, ne o rodině. Návrh dalšího postupu: `PLAN-rodina-datovy-model.md`. |

### ⚠️ Nový nález — pre-existing test drift

`tools/smoke_detektor.js` a `tools/smoke_review.js` **selhávají i na nedotčených
souborech přímo z repozitáře** (ověřeno na čistém `/mnt/project` bez jakéhokoli
zásahu v S20):
- `smoke_detektor.js` — regex `const detTxs = ...\n  const subTxs = ...` v `projects.js`
  už nesedí na aktuální strukturu kódu, `match()` vrací `null`.
- `smoke_review.js` — `revTimePatternReady` není nikde deklarované ve zdroji,
  který test extrahuje.

Nejde o nic, co způsobila S20 — testy zjevně zastaraly vůči kódu v některé
z předchozích sessions a nikdo to nezachytil, protože smoke testy se nespouští
automaticky. **Navrhuju založit jako nový bug (další volné číslo) a opravit
v některé z příštích sessions** — buď opravit regex/extrakci v testu, nebo pokud
testovaná logika už neexistuje, test formálně zrušit.

### ČÁST A ze session 19 — stav po konzultaci s Milanem
- **A1** (Resend klíč) — Milan použil GitHub bypass, klíč revokovat neplánuje. Riziko zůstává, pokud šlo o reálný klíč.
- **A2** (nasazení) — `worker.js` v projektu je v9.97 s `/cnb`, odpovídá očekávání; živé nasazení do Cloudflare Milan nepotvrdil/needěl ověřit v této session (nemá devtools po ruce).
- **A3** (Google Play D-U-N-S) — odloženo, Milan zvažuje osobní vývojářský účet.
- **A4** (Premium v TWA) — PWA/TWA zatím vůbec nezaloženo, Premium se nabízet bude (řešení EOP vs. Google Play Billing zůstává otevřené, viz poznámka o personal účtu bez EOP).
- **A5** — ✅ hotovo (viz výše).
- **A6** (announcements.js) — neověřeno, Milan nemá přístup k DevTools na použitém zařízení.

---

## Session 20 – závěrečný stav (v10.04 → v10.27)

Kompletní přehled v `Summary_s20.md`, detaily v `patch-session20.md`.

**Hotovo:** TODO-231 (našeptávač) · TODO-234 (onboarding) · TODO-235 (serverová
agregace komunity) · TODO-230 částečně · FIX-272 až FIX-292 · rešerše všech
33 funkčních celků (8 dokumentů).

**Nezapočato:** TODO-228 (váha S2) · TODO-233 (uživatelské menu).
**Odloženo Milanem:** TODO-232 (administrace tagů).

**Čeká na Claudea příště:** Fáze 2 opravy sdílení (viz sekce výše) a úklid
`COMMUNITY_LEGACY_READ` v `admin.js` po ověření agregace.

---

# ══════════════════════════════════════════════════════════════════
# SESSION 21 (2026-09-02 až 09-04) · v10.28 – v10.50
# ══════════════════════════════════════════════════════════════════

## ✅ DOKONČENO v Session 21

- ✅ **TODO-236** Onboarding → checklist. Přeskočené nastavení skončí v průvodci
  na Přehledu. Dva příznaky místo jednoho: `onboardingDone` („už jsem se ptal")
  a `onboardingSkipped` („uživatel neodpověděl"). Druhý krok – dotaz na půjčku,
  podmínka shodná s `_debtsKnown` v premium.js.
- ✅ **TODO-237** Třetí scénář simulace podmíněný (ADR-119).
- ✅ **TODO-239** Odeslat pozvánku přes Web Share API (WhatsApp/Signal/Messenger).
- ✅ **TODO-240** Tři úrovně sdílení transakcí (ADR-124) + Rodinný souhrn čte `catSums`.
- ✅ **TODO-241** Archivace peněženek a kategorií místo mazání (ADR-126).
- ✅ **TODO-242** Přepínač rozsahu Já / Domácnost / člen řídí celou stránku.
- ✅ **TODO-233** Uživatelské menu jako samostatná stránka `js/ucet.js`.
- ✅ **Fáze 2 opravy sdílení** (FIX-318) – viselo od S20.
- ✅ **Úklid `COMMUNITY_LEGACY_READ`** – byl to mrtvý kód i uvnitř (`allUsers`
  se nikdy neplnilo, takže i po zapnutí by počítal nuly).
- ✅ **Skupinová domácnost** (FIX-319, ADR-122/123).

---

## 🔴 P1 – OTEVŘENÉ PO SESSION 21

### TODO-228 · Váhy ve Finančním skóre (přetrvává z S20)
Potvrzení „nemám dluh" rozdá **100 z 310 bodů** za jedno kliknutí. Souvisí:
- Prázdný účet dostane hodnocení **„Výborné" 150/150** – formálně správně
  (zúžená škála), fakticky nesmysl.
- Měsíční report ukáže **67/100 a „Odkládáš slušně"** hned pod větou
  „Bez příjmu nelze poměr spočítat". Dvě věty si odporují na jedné kartě.

**Navržené pravidlo (k odsouhlasení):** nespočítaná složka nemá číslo ani slovní
hodnocení – ani nulu, ani padesátku. Nula lže stejně jako padesátka, jen opačným
směrem. Dokud není podložená aspoň polovina škály, místo známky se napíše,
že na hodnocení není dost dat.

### TODO-243 · Ověřit skupinovou domácnost se TŘEMI účty
Se dvěma účty se ověří, že skupina funguje, ale ne to podstatné: že se třetí
propojí s oběma, aniž by ho někdo přidával podruhé.

### TODO-244 · Ověřit režim „Souhrny" v provozu
`catSums` se posílá a Rodinný souhrn ho čte, ale nikdo to nevyzkoušel naživo.

---

## 🟡 P2 – STŘEDNÍ PRIORITA

### TODO-238 · Měsíční report jako zpráva (Milanův nápad, S21)
Automaticky vygenerovaný report do Nastavení → Zprávy nebo do uživatelského
panelu. `report.js` umí report spočítat, `announcements.js` umí doručit zprávu –
chybí **spouštěč**, a ten musí být na serveru (Cloudflare Cron), ne v prohlížeči,
jinak ho dostane jen ten, kdo appku prvního v měsíci otevřel.

K rozhodnutí: (a) obsahuje AI komentář? (pak je to Premium kvůli ceně, ne
hodnotě), (b) posílat i e-mailem přes Resend, nebo jen do appky?

### TODO-245 · Agregáty pro další karty v Rodinném souhrnu
Měsíční report, Finanční obraz, Příští měsíc a Predikce nejsou uzly, ale
**výpočty nad transakcemi** – v režimu „Souhrny" je z výřezu nespočítáš.
Potřebují vlastní agregát: pár čísel za měsíc, ne surová data. Po ADR-121
je přidání jednoho klíče do povolovacího seznamu snadné.

### TODO-246 · Sloučit `partners` do domácností a starý mechanismus odstranit
Dnes běží dva mechanismy vedle sebe (`loadPartners` čte oba). Odstranění
`partners` by znamenalo, že sdílet jde jen přes domácnost – čistší, ale
nevratné a rozpojilo by každého, kdo je spárovaný jmenovitě.

**Nejlepší chvíle:** hned po vymazání dat a startu od nuly, kdy není koho rozpojit.

### TODO-247 · Nástroj na opravu osiřelých transakcí
Kontrola integrity hlásí transakce odkazující na smazanou kategorii/peněženku
a přesuny s jednou stranou. Hromadné přiřazení s náhledem, bez tichých změn.
**Milan odložil** – maže data a začíná od nuly.

---

## 🟢 P3 – NIŽŠÍ PRIORITA

### TODO-248 · Zápis adminských náhledů do `activity`
Admin má právo číst finance uživatelů a uživatelé o tom nevědí. Nezaznamenaný
přístup se špatně obhajuje. Patří k tomu i zmínka v zásadách ochrany údajů
pro Google Play.

### TODO-249 · Uklidit mrtvý kód v `admin.js`
Záložní větev nastavuje `window.viewingUid`, což nikdy nefungovalo –
`viewingUid` je `let`, takže vlastnost na `window` nevytváří.

### TODO-250 · `smoke_virtualni.js` – doplnit test archivace
Po ADR-126 přibyl příznak `archived`, který sada zatím netestuje v kontextu
`assetLiqTotals`.

---

## 📋 ROZHODNUTÍ ČEKAJÍCÍ NA MILANA

1. **TODO-228** – přijmout navržené pravidlo o nespočítaných složkách?
2. **TODO-238** – AI komentář v reportu ano/ne, e-mail ano/ne?
3. **Sekce Data & soukromí** – nechat v Nastavení, nebo přesunout na Můj účet?
   (Claude doporučuje nechat: jsou to funkce nad daty, ne informace o uživateli.)
4. **Limit 6 členů domácnosti** – vynutit i v pravidlech, nebo stačí v aplikaci?

---

---

## DOPLNĚK · Session 21, druhá část (v10.51 – v10.59)

### ✅ Dokončeno
- ✅ **TODO-254** GDPR export (čl. 15) v Admin → Údržba
- ✅ **TODO-255** Zrušení předplatného u Stripu při smazání účtu
- ✅ **TODO-256** Náhrobky smazaných účtů (`deletedAccounts`)
- ✅ **TODO-257** Výplatnice – fáze 1 (šablona, zadávání, import s kontrolou)
- ✅ **TODO-258** Výplatnice – fáze 2 (grafy složení, podíl pevné složky, srážky)
- ✅ **TODO-259** Výplatnice – fáze 3 (detektor přesunu)
- ✅ **FIX-325** Zarovnání pole „Čistá výplata"
- ✅ **FIX-326** Hodinová sazba z fondu konkrétního měsíce

### 🔴 Nové otevřené

**TODO-260 · Import výplatnic přes výběr souboru**
Dnes se vkládá text do pole. Milan: *„ten ruční import u mě vážně neklapne."*
Tlačítko pro nahrání `.json` souboru místo kopírování.

**TODO-261 · Předpověď výplaty z odpracovaných hodin**
Původní zadání, které zbývá. Pracovní kalendář zná hodiny, výplatnice zná
sazby. Předpověď = `hodiny × sazba + průměr pravidelných prémií`, u pohyblivé
části s výslovnou poznámkou, že jde o odhad.
Blokuje: **PPÚ se mění čtvrtletně** (u Milana 141 → 248 → 220 → 184 → 229),
takže se pro budoucí měsíc musí odhadnout, ne převzít.

**TODO-262 · Mobilita – dopočítat vzorec**
Sazba 0,13 vychází na ≈ 13 % tarifu, kráceno odpracovaným fondem. Dva měsíce
sedí na korunu, dva se liší o necelé procento. Zatím ruční zadání.

### 🟡 Doplnění k rozpracovanému

**TODO-245** (agregáty pro Rodinný souhrn) — přibyl další kandidát: výplatnice
se **záměrně nesdílí**, ale podíl pevné složky by jako agregát smysl dával.
K rozhodnutí, ne k implementaci.

---

## AKTUALIZOVANÝ SEZNAM ROZHODNUTÍ ČEKAJÍCÍCH NA MILANA

1. **TODO-228** – přijmout pravidlo o nespočítaných složkách?
2. **Skóre v2** – váhy 30/25/20/15/10, práh pokrytí 50 %, S3 proti výdajům,
   bonus +5, co s historií (viz `NAVRH-skore-v2.md`, 5 otázek)
3. **Finanční obraz** – co bodovat, rozpětí ±60/65, tvar C2
   (viz `NAVRH-obraz-bodovani.md`, 5 otázek)
4. **TODO-238** – AI komentář v měsíčním reportu ano/ne, e-mail ano/ne?
5. **Sekce Data & soukromí** – nechat v Nastavení? (Claude doporučuje nechat)
6. **Limit 6 členů domácnosti** – vynutit i v pravidlech?
7. **TODO-251** – přečíslovat duplicitní ADR?
8. **TODO-232** – tagy dokončit, nebo smazat?
9. **OPEN-013** – `.xlsm` dodělat, nebo zavřít?
10. **TODO-260** – import přes výběr souboru? (Claude doporučuje ano)

---

---

# Session 22 (2026-09-12 až 2026-09-16) · v10.59 → v10.82

> Uzavřené a nové úkoly ze Session 22.

### ✅ Uzavřeno v Session 22
- [x] **TODO-228** · Váhy skóre — hotovo (v10.60), viz `bugs.md` FIX-327
- [x] **TODO-014** · ~~dělení účtenky na transakce podle kategorií~~ vráceno na jednu transakci (v10.73), viz `decisions.md` ADR-142

### TODO-263 · Ověřit celý tok načisto **(Session 22)**
- **Popis:** Smazat data, naskenovat Kaufland (jedna transakce za 1 490,99 s odečtenou slevou) a řeznictví (123 Kč, žádné varování na zaokrouhlení). Zkontrolovat Obraz, Tagy, poznámky v Deníku, nahlášení účtenky a routu `/inflace`.
- **Priorita:** 🔴 P1 — 24 verzí ověřených jen v testovacím prostředí.

### ✅ TODO-264 · HOTOVO v13.23 · Retirovat staré skóre 0–100 **(Session 22)**
- **Popis:** Žije v kartě „Cesta finančního zdraví". Proměnná `score` je použitá na desítkách míst, takže záměna za 0–200 musí projít všechny.
- **Priorita:** 🟡 P2 — až po srovnání obou čísel na reálných datech.
- **🔗 Souvisí s:** TODO-265

### TODO-265 · Okno ve snímku historie skóre **(Session 22)**
- **Popis:** Snímky ukládají `rawTotal`, ale ne délku okna. Graf tak porovná čísla z různých oken.
- **Priorita:** 🟡 P2
- **🔗 Cross-reference:** `bugs.md` FIX-335 — táž past

### TODO-266 · „Kam růst přistál" zpět do bodování **(Session 22)**
- **Popis:** Až se nasbírá historie šablon (`S.fixedLog`, od v10.64). První srovnání za pár měsíců, plnohodnotné za šest. Kotvy s **obráceným směrem** proti původnímu návrhu: vyšší podíl v trvalých závazcích = horší.
- **Priorita:** 🟢 P3 — čeká na data, nic dělat netřeba.
- **🔗 Cross-reference:** `bugs.md` FIX-333

### TODO-267 · Výplatnice: složka „za čas" **(Session 22)**
- **Popis:** Přesčasy se berou z fondu vs. odpracováno. Páska umí rozlišit i příplatky za přesčas, noční a víkend — přesnější.
- **Priorita:** 🟢 P3

### TODO-268 · Deník level 2 — hlasový diktát **(Session 22)**
- **Popis:** Web Speech API, `lang='cs-CZ'`, `continuous`. Tlačítko se musí schovat, když API není (iOS Safari). Text jde do pole k úpravě, neukládá se automaticky.
- **Priorita:** 🟢 P3 · odhad hodina

### TODO-269 · Deník level 3 — notifikace **(Session 22)**
- **Popis:** Infrastruktura je v `push.js`. Otevřená otázka je **co a kdy** připomínat, aby to nebylo otravné.
- **Priorita:** 🔵 Nice-to-have

### TODO-270 · Spouštěč smoke testů **(Session 22)**
- **Popis:** V S22 vzniklo 18 testů, Milan je nespouští a 21 starších v testovacím prostředí padá na cestách. Buď jeden příkaz, který projde celou sadu, nebo je vést jen jako dokumentaci záměru.
- **Priorita:** 🟡 P2
- **🔗 Cross-reference:** `CLAUDE_SKILLS.md` SKILL 48

### TODO-271 · Pojistka u volby „Celkově" v Obrazu **(Session 22)**
- **Popis:** `_obrazOkno()` zkracuje okno na polovinu historie. Chybí kontrola, že na obou koncích jsou aspoň tři měsíce s daty.
- **Priorita:** 🟢 P3

---

# Session 23 (2026-09-25) · v10.82 → v11.04

> Uzavřené a nové úkoly ze Session 23. Kontext v `patch-session23.md`.

### ✅ Uzavřeno v Session 23
| ID | Co bylo hotovo |
|---|---|
| TODO-277 | Archiv dokladů – server (R2) i klient, úklid při smazání účtenky a účtu |
| TODO-282 | Radar: záložky Měsíc a Do výplaty dorovnány, okno od výplaty do konce měsíce |
| TODO-289 | Escapování textů od uživatelů v admin panelu *(zbývá `announcements.js` a `lepsi-uver.html`)* |
| TODO-290 | Oficiální inflace z DataStatu ČSÚ + karta „tvoje vs. oficiální" |
| TODO-293 | Hláška místo grafu s jedním bodem při záložním zdroji ČSÚ |
| TODO-294 | Play režim (nákup nahrazen textem bez odkazu, triál zůstává) |
| TODO-295 | Souhlas se zasíláním novinek + export e-mailů + hromadná zpráva |
| TODO-304 | Archiv dokladů – záložka 📎 Doklady se zárukami |
| TODO-305 | Stav kvóty dokladů (X z 300) |
| TODO-310 | Jednotná normalizace názvů (`normName` / `normQty` / `normKey`) |
| TODO-277b, 277c | Součást TODO-277 (klient archivu, úklid fotek) |
| TODO-286 | Přesuny v „Od výplaty k výplatě" – `bugs.md` FIX-364 |

Částečně (nechat otevřené): **TODO-272** (zbylé karty Obrazu) a **TODO-276** (obecné názvy i v osobní inflaci a Detektoru).

### Úkoly Session 23

### TODO-272 · Zbylé skryté karty v Obrazu **(Session 23)**
- **Popis:** Projít `renderObraz` na zbylé `? '' :` karty (`nwCard`, `_rezervaCard`, `momentumCard`) – stejný vzor jako FIX-348.
- **Priorita:** 🟡 P2
- **Stav:** ⚠️ částečně – sekce 3, 4 a 8 opraveny (FIX-348), zbývají `nwCard`, `_rezervaCard`, `momentumCard`

### TODO-273 · Ověřit pravidlo 7 (slevy) na skutečných účtenkách **(Session 23)**
- **Popis:** Ověřit pravidlo 7 promptu na 5+ skutečných účtenkách se slevou (Kaufland, Penny, Albert). Když model `negativeLines` plní spolehlivě, zvážit hlášení „viděl jsem slevu, ale nesedí" do adminu.
- **Priorita:** 🟡 P2
- **Stav:** ⬜ Otevřené

### TODO-274 · Opravit `smoke_s21b.js` **(Session 23)**
- **Popis:** Opravit `smoke_s21b.js` (FIX-309) – testuje tvar kódu, ne chování.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-275 · Peněženka u transakcí z účtenek při více peněženkách **(Session 23)**
- **Popis:** Transakce z účtenek bez peněženky u účtů s více peněženkami: nabídnout hromadné doplnění v Peněženkách.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-276 · Obecné názvy i v osobní inflaci a Detektoru **(Session 23)**
- **Popis:** Použít `rpIsGenericName` i v `inflace.js` (osobní inflace), v Detektoru a v „Pravidelně nakupuješ" (počty kusů).
- **Priorita:** 🟡 P2
- **Stav:** ⚠️ částečně – helper `rpIsGenericName` existuje (FIX-357), zbývá `inflace.js`, Detektor, „Pravidelně nakupuješ"

### TODO-277 · Archiv účtenek s fotkou **(Session 23)**
- **Popis:** **Archiv účtenek s fotkou** (Milan: hlídání stáří spotřebičů, záruky). Fotky se dnes NEUKLÁDAJÍ – jdou jen do workeru k analýze. Návrh: příznak „📌 Uschovat" v editoru → zmenšená fotka (~150–250 kB) do úložiště mimo RTDB, k ní název, datum, poznámka, záruka do (měsíce) a připomínka před koncem. Úložiště rozhodnout: Firebase Storage (ověřit podmínky tarifu) vs. Cloudflare R2 přes stávající worker. Do RTDB jen metadata + odkaz. Počítat s GDPR exportem/mazáním (FIX-324: nevratné smazání musí uklidit i fotky).
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – Archiv dokladů – server (R2) i klient, úklid při smazání účtenky a účtu (v10.99, v11.01)

### TODO-278 · Mobilní přetékání velkých čísel na dalších stránkách **(Session 23)**
- **Popis:** Projít zbylé stránky na mobilní přetékání velkých čísel v Syne (Dashboard stat karty, Report).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-277b · Archiv – klientská část **(Session 23)**
- **Popis:** Klientská část archivu: tlačítko „📌 Uschovat" v editoru účtenky, zmenšení fotky na ~250 kB před odesláním (canvas), metadata v RTDB (název, datum, poznámka, záruka do), obrazovka archivu s náhledy přes blob URL, připomínka před koncem záruky.
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – součást TODO-277 – 📌 Uschovat doklad, zmenšení na 1200 px / JPEG 0,7, záložka 📎 Doklady (`features.md`, Archiv dokladů)

### TODO-279 · IndexedDB cache náhledů dokladů **(Session 23)**
- **Popis:** Zvážit u archivu `IndexedDB` jako cache, ať se náhledy netahají z R2 při každém otevření (Class B operace jsou sice levné, ale zbytečné).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-280 · Odstranit staré `pristiCfg[ym].custom` **(Session 23)**
- **Popis:** Po pár měsících ověřit, že nikdo nemá staré `pristiCfg[ym].custom`, a odstranit `pristiAddCustomLegacy` i render těch položek.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-281 · Tlačítko „Zopakovat" u jednorázové šablony **(Session 23)**
- **Popis:** Zvážit u jednorázové šablony tlačítko „Zopakovat" (vytvoří novou se stejnými údaji a novým datem) — typicky servis auta jednou ročně, kde „Ročně" je moc svázané.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-282 · Radar: dorovnat záložky Měsíc a Do výplaty **(Session 23)**
- **Popis:** **Radar: dorovnat záložky Měsíc a Do výplaty.** „Srovnání s minulým cyklem" je jen v Do výplaty; graf „den po dni" a „Kam směřuju" jen v Měsíci. `renderRadar` a `renderRadarPayday` jsou oddělené větve a za tři sessions se rozešly. Obě funkce osamostatnit, aby šly volat z obou záložek; „minulý cyklus" ≠ „minulý měsíc", takže srovnání potřebuje vlastní výpočet okna.
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – záložky Měsíc a Do výplaty dorovnány, okno od výplaty do konce měsíce (`radarPaydayWindow`)

### TODO-283 · Kalibrace rozpětí projekce **(Session 23)**
- **Popis:** Po pár měsících ověřit na reálných datech, jestli rozpětí (±√k) není moc široké nebo moc úzké — kalibraci umožní měření přesnosti predikce (TODO-098).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-284 · Přepínač Výdaje/Příjmy i v Sezónnosti a Tempu **(Session 23)**
- **Popis:** Zvážit přepínač Výdaje/Příjmy i v grafu „Sezónnost" a „Tempo" na stránce Predikce (dnes sleduje jen kumulativní graf).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-285 · (bez popisu) **(Session 23)**
- **Stav:** ❓ Záznam bez popisu (v podkladech jen „.“) – doplnit, nebo zrušit

### TODO-286 · Přesuny v „Od výplaty k výplatě" **(Session 23)**
- **Popis:** „Od výplaty k výplatě" v Radaru nevylučuje přesuny (`cycAllExp` nemá `isTransferTx`), nový graf v Měsíci je vylučuje → při přesunech mohou oba grafy za stejné dny ukázat jiný součet. Sjednotit na `radarCharGroupOf` + stejný filtr.
- **Priorita:** 🟢 P3
- **Stav:** ✅ Hotovo (Session 23) – vyřešeno `bugs.md` FIX-364

### TODO-287 · Tooltip na grafu Od výplaty den po dni **(Session 23)**
- **Popis:** Tooltip na grafu Od výplaty den po dni (hodnota a datum pod prstem), dnes jen popisky os a bod „dnes".
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-288 · Očekávaná výplata z příjmové šablony **(Session 23)**
- **Popis:** Odhad očekávané výplaty bere největší příjem v okně. Když má uživatel příjmovou šablonu, brát částku z ní (přesnější).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-289 · Escapování textů v ostatních renderech **(Session 23)**
- **Popis:** Projít ostatní rendery textových seznamů na stejnou díru (`announcements.js` oznámení, admin Leady/Doporučení/Hlášení účtenek – tam jsou texty od UŽIVATELŮ, riziko je vyšší než u changelogu).
- **Priorita:** 🟡 P2
- **Stav:** ⚠️ admin panel hotov (`bugs.md` FIX-373) · zbývá `announcements.js` a `lepsi-uver.html`

### TODO-290 · Oficiální inflace z DataStatu ČSÚ **(Session 23)**
- **Stav:** ✅ Hotovo (Session 23) – oficiální inflace z DataStatu ČSÚ + karta „tvoje vs. oficiální" (FIX-368–372, v10.93)

### TODO-291 · Míra inflace (průměrná roční) v kartě **(Session 23)**
- **Popis:** Zvážit v kartě i „míru inflace" (`PR`, průměrná roční) vedle meziroční – hodí se na hodnocení celého roku.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-292 · Smazat starý `smoke_inflace.js` **(Session 23)**
- **Popis:** `smoke_inflace.js` (starý, S22) testuje zrušený formát a má natvrdo cestu → smazat, nahrazen `smoke_worker_inflace.mjs`.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-293 · Hláška místo grafu s jedním bodem **(Session 23)**
- **Popis:** Appka: když `radaNeuplna`, v kartě Inflace místo grafu s jedním bodem napsat „vývoj za 13 měsíců se ukáže po propojení vlastního výběru ČSÚ" (s příštím vydáním appky v10.96).
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – hláška místo grafu s jedním bodem (`bugs.md` FIX-374)

### TODO-294 · Play režim appky **(Session 23)**
- **Popis:** Play režim appky (varianta A dle zásad Google Play): detekce TWA, nahrazení nákupních tlačítek TEXTEM bez odkazu („Premium si aktivuješ na financeflow.cz"), `firebase.json` → přesměrování `/.well-known/assetlinks.json`, Bubblewrap.
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – nákup nahrazen textem bez odkazu, triál zůstává (FIX-380, FIX-381, v10.98 + v11.00)

### TODO-295 · Souhlas se zasíláním novinek **(Session 23)**
- **Popis:** Souhlas se zasíláním novinek (Nastavení + onboarding, výchozí nezaškrtnuto), doplnit účel do `legal.html`, v adminu export e-mailů JEN se souhlasem + odhlašovací odkaz v každém e-mailu (Resend už ve workeru je).
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – souhlas se zasíláním novinek + export e-mailů + hromadná zpráva (v10.97, ADR-166)

### TODO-296 · Souhlas i v onboardingu **(Session 23)**
- **Popis:** Souhlas nabídnout i v onboardingu (dnes jen v Nastavení) — až po zvážení, ať to nepůsobí jako nátlak při registraci.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-297 · Odhlašovací odkaz místo textu **(Session 23)**
- **Popis:** Odhlašovací **odkaz** místo textové instrukce (`/unsubscribe?token=…` ve workeru) — jednodušší pro uživatele, ale vyžaduje token a zápis do RTDB.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-298 · GDPR přehled – zdroj údajů, samostatná záložka **(Session 23)**
- **Popis:** GDPR přehled: doplnit zdroj údajů („od vás", „automaticky z používání") a zvážit samostatnou záložku GDPR v adminu místo sekce v Údržbě (Milan ji hledal).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-299 · Screenshots v manifestu **(Session 23)**
- **Popis:** Doplnit do manifestu `screenshots` (PWABuilder to hlásí žlutě a Google Play je stejně bude chtít do popisu).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-300 · Staré odkazy po zrušení catch-all rewrite **(Session 23)**
- **Popis:** Ověřit, že po zrušení catch-all rewrite nic neodkazuje na neexistující adresy bez přípony (staré odkazy v e-mailech, QR kódy).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-301 · Druhý otisk do `assetlinks.json` po nahrání do Play **(Session 23)**
- **Popis:** Po prvním nahrání do Play doplnit do `assetlinks.json` otisk podpisového klíče Google Play (viz výše) a znovu nasadit web.
- **Priorita:** 🔴 P1
- **Stav:** ⬜ Otevřené

### TODO-302 · Kontrola Play režimu před schválením **(Session 23)**
- **Popis:** Než balík půjde ke schválení: projít appku v Play režimu (`?play=1`) a zkontrolovat, že nikde nezůstal klikací odkaz na nákup — včetně Oznámení, onboardingu a e-mailových šablon otevíraných z appky.
- **Priorita:** 🟡 P2
- **Stav:** ⬜ Otevřené

### TODO-303 · Věta do Oznámení v Play režimu **(Session 23)**
- **Popis:** Zvážit v Play režimu doplnění věty do Oznámení (text bez odkazu) při vydání nové nabídky.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-304 · Samostatná obrazovka archivu (📎 Doklady) **(Session 23)**
- **Popis:** Samostatná obrazovka archivu: seznam uschovaných dokladů s náhledy, „záruka do" a připomínka před koncem (původní Milanův záměr „hlídat stáří spotřebičů"). Dnes je doklad dostupný jen z editoru své účtenky.
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – záložka 📎 Doklady se zárukami (v11.01)

### TODO-305 · Stav kvóty dokladů (X z 300) **(Session 23)**
- **Popis:** Zobrazit stav kvóty (X z 300) v Nastavení nebo v Analýze účtenek.
- **Priorita:** 🟢 P3
- **Stav:** ✅ Hotovo (Session 23) – stav kvóty X z 300 v záložce Doklady

### TODO-306 · Endpoint `/ean/{kod}` ve workeru **(Session 23)**
- **Popis:** Endpoint `/ean/{kod}` ve workeru: User-Agent, cache, ochrana proti opakovaným dotazům na stejný kód.
- **Priorita:** 🟡 P2
- **Stav:** ⬜ Otevřené

### TODO-307 · Report: karty útraty podle skupin **(Session 23, Milan)**
- **Popis:** Report: karty útraty podle skupin — Bydlení · Doprava · Předplatné · Nákupy · Zábava · Jídlo a pití. Potřebuje mapování kategorie → skupina (několik kategorií do jedné karty) a rozhodnout, zda skupiny nastavovat ručně, nebo odvodit z COICOP.
- **Priorita:** 🟡 P2
- **Stav:** ⬜ Otevřené

### TODO-308 · EAN u položky účtenky **(Session 23, Milan)**
- **Popis:** EAN u položky účtenky: k naskenované položce přiřadit kód z obalu (mimo pečivo, ovoce, zeleninu a vážené zboží). Spojuje AI čtení účtenky s katalogem výrobků — doplnit do `PLAN-mapa-produktu.md` jako rozšíření F5.
- **Priorita:** 🟡 P2
- **Stav:** ⬜ Otevřené

### TODO-309 · Upozornění na konec záruky mimo Doklady **(Session 23)**
- **Popis:** Upozornění na konec záruky i mimo záložku Doklady (dlaždice na Dashboardu nebo push) — dnes se uživatel musí podívat sám.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-310 · Sjednotit klíče položek **(Session 23)**
- **Popis:** Sjednotit klíče položek (příprava Mapy produktů, `PLAN-mapa-produktu.md` F1) — dnes 4 různé normalizace na 8 místech, viz soupis níže.
- **Priorita:** 🟡 P2
- **Stav:** ✅ Hotovo (Session 23) – `normName` / `normQty` / `normKey` v `helpers.js`, přepojeno 9 míst (v11.03)

### TODO-311 · Starý klíč učení kategorií – ověřit a přepsat **(Session 23)**
- **Popis:** Po pár týdnech ověřit v adminu, kolik záznamů učení kategorií je ještě pod starým klíčem, a zvážit jednorázový přepis (dnes se čtou oba).
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

### TODO-313 · Admin Mapa položek – filtr a hledání **(Session 23)**
- **Popis:** V adminu doplnit filtr „jen nenamapované" a hledání – při stovkách položek bude seznam dlouhý.
- **Priorita:** 🟢 P3
- **Stav:** ⬜ Otevřené

---

# Session 24 (2026-09-26 až 2026-10-03) · v11.04 → v11.26

> Uzavřené a nové úkoly ze Session 24. Kontext v `Summary_s24.md`.

### ✅ Uzavřeno v Session 24
| ID | Co bylo hotovo |
|---|---|
| TODO-306 | Worker `/ean` – 4 databáze OFF, kešování (nalezeno 90 dní, nenalezeno 14 dní), limit 200/h (v11.06) |
| TODO-307 | Karty útraty v Reportu – po kategoriích (v11.18), účtenky po položkách přes taxonomii + ruční karta u kategorie (v11.21) |
| TODO-308 | EAN u položky účtenky – 📷 v editoru, živá kamera i fotka kódu (v11.06) |
| TODO-312 | Mapa položek F3 – osobní vrstva (`categoryMappings` + `zdroj:'uzivatel'`, ADR-169) (v11.05) |
| TODO-289 | Escapování – zbytek: ikona v Oznámeních; `lepsi-uver.html` prověřen (v11.20) |
| TODO-311 | Starý klíč učení kategorií – čtení odstraněno po smazání dat (v11.20) |
| TODO-314 | Přeřadit staré účtenky podle mapy – náhled + potvrzení (v11.22) |

Částečně: **TODO-313** (filtr a hledání v Mapě – u uživatele i adminu hotovo; admin má filtr Vše / Bez obecného názvu / V taxonomii).

### Nové úkoly Session 24

### TODO-315 · Vyhodnotit pokrytí EAN na běžném nákupu **(Session 24)**
- **Popis:** Na ~20 balených výrobcích z jednoho nákupu zjistit, kolik jich databáze zná. Milan: „výsledky tak napůl". Od v11.24 lze neznámý výrobek doplnit fotkou obalu.
- **Priorita:** 🟢 P3 · **Stav:** 🟡 Částečně (Milan testoval)

### TODO-316 · Living MD soubory na GitHubu jsou zastaralé **(Session 24)**
- **Popis:** `doc/*.md` v repu jsou ze Session 5–8. Aktuální jsou jen v Projektu (úložiště 100 %). Nahrát aktuální verze do repa.
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Otevřené (Milan)

### TODO-317 · Měsíční report PDF – fáze F2 (napojení na data) **(Session 24)**
- **Popis:** Schválený návrh `report-nahled-v4.html` (Free 2 strany, Premium 4 strany) napojit na skutečná data a přidat „📄 Stáhnout PDF" do Měsíčního reportu. Premium: AI komentář, AI hodnocení, AI predikce, AI doporučení, rozbor, účtenky. AI text generovat jen z předpočítaného JSONu s ověřením čísel (viz rešerše „Měsíční finanční report FinanceFlow").
- **Priorita:** 🟡 P2 · **Stav:** 🟡 F2 hotovo (v11.27) – report na skutečných datech v **Report (🗂️) → 📄 Měsíční report** (Milan: „osobně bych ho umístil do Report2"), Free 2 strany / Premium 4 strany, tisk do PDF. Stránka Report odemčena pro Free, matice kategorií jen Premium.
- **Zbývá (F3):** AI vrstva přes worker (komentář, hodnocení, predikce, doporučení – dnes spočítané pravidly a tak označené); doladění vzhledu podle Milana („pak to ještě trochu poupravíme"); zůstatek den po dni místo pohybu peněz (potřebuje historii peněženek); příjmy do odhadu i mimo šablony.

### TODO-318 · Vodopád „Od příjmu k úspoře" i v aplikaci **(Session 24)**
- **Popis:** Graf 2.1 z návrhu reportu (příjmy → skupiny výdajů → ušetřeno) chce Milan i v appce – kandidát: Měsíční report → nahoru, nebo Dashboard.
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Otevřené (Milan: „takový bych chtěl mít i v aplikaci")

### TODO-319 · Přepínač „kam zapisovat" u sdílených dvojic kategorií **(Session 24)**
- **Popis:** U ↔ dvojic (Letenka ↔ Doprava › Letadlo) osobní volba „obojí / jen samostatná / jen podkategorie" – druhá se jen schová z nabídky, data se nemění, součet obou míst díky vazbě.
- **Priorita:** 🟢 P3 · **Stav:** ⏸ Odloženo (Milan: „pamatuj na to")

### TODO-320 · Česká databáze výrobků (taxonomie) **(Session 24)**
- **Popis:** Vlastní česká databáze výrobků místo / vedle Open Food Facts.
- **Priorita:** 🟢 P3 · **Stav:** ⏸ Odloženo – až budou uživatelé

### TODO-321 · Revize zbylých kategorií **(Session 24)**
- **Popis:** Z návrhu `NAVRH-kategorie.md` schválena jen Péče o sebe (cat47) a bankomat jako přesun. Zbytek (přejmenování Jídlo & Nákupy → Potraviny, Jídlo & Pití → Restaurace & kavárny, Základní + Výběrové) čeká na rozhodnutí; Milan má obavu měnit logiku sdílených kategorií.
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Čeká na rozhodnutí

### TODO-322 · Vyzkoušet v provozu (po nasazení v11.15–v11.26) **(Session 24)**
- **Popis:** Blok 📟 v transakci + odečet, Detail spotřeby (dvoutarif), Vozidla + příspěvky (doplnit peněženku u 25 000 Kč), AI COICOP, ⭐ Hlavní zdroj příjmů (Radar → Do výplaty), Free 3 účtenky (testovací účet), karty v Reportu po položkách, menu klepnutím vedle, kamera v appce z Play, fotka obalu/živin, přeřazení starých účtenek, samostatné skenování EAN, Inflace „Co tě zdražuje nejvíc".
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Otevřené (Milan)

### Stále otevřené z dřívějška
TODO-301 (druhý otisk `assetlinks.json` po nahrání do Play) · TODO-309 (konec záruky na Dashboardu) ·
Google Play (účet, 12 testerů, IČO a jméno v `legal.html`, screenshoty) · TODO-272, 273, 274, 275, 276.
Zamítnuto Milanem: rozpad výplaty z Výplatnice na mzdu/přesčas/bonus („komplikace").

---

# Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61

> Uzavřené a nové úkoly ze Session 25. Kontext v `Summary_s25.md`. Obsahuje i dodatek v11.28–v11.30 (2026-10-04 až 05), který mezi S24 a S25 nebyl zapsán.

### ✅ Uzavřeno v Session 25
| ID | Co bylo hotovo |
|---|---|
| TODO-317 | Měsíční report F3: zůstatek den po dni a report e-mailem jako PDF (v11.28), **AI komentář** – shrnutí, hodnocení, 3 postřehy, doporučení, výhled – s ověřením každého čísla (v11.47). Zbytek přesunut: odhad příjmů mimo šablony → TODO-325, doladění vzhledu podle Milana průběžně. |
| TODO-309 | Konec záruky na Dashboardu – upozornění ≤ 60 dní, klepnutím do 📎 Doklady (v11.46) |
| TODO-276 | Obecné názvy oddělení („Pečivo", „Uzeniny 21 %") se v Inflaci, Detektoru ani „Pravidelně nakupuješ" nepočítají jako výrobek (v11.46) |
| TODO-322 | Nahrazeno TODO-332 – Milan nasadil do v11.30 a průběžně posílal nálezy (z nich FIX-405 až FIX-442) |

Částečně:
- **TODO-313** · Filtr a hledání. 📦 Moje výrobky mají filtry neznámý / bez živin / bez českého názvu / nepřiřazený a hledání (v11.49).
- **TODO-315** · Pokrytí EAN. Neznámý kód jde od v11.50 zapsat ručně a od v11.57 doplnit fotkou českého popisku.
- **TODO-316** · MD na GitHub. V S25 jsou připravené všechny MD soubory k nahrání, Milan je nahraje.

### Upřesnění starých úkolů
- **TODO-144** (základní měna) je **hotový od Session 15** (v8.58–v8.61, viz sekce S15). Řádky „⏳ Otevřeno“ v tabulkách S14 jsou historický stav. V S25 jsem ho mylně vykládal jako otevřený (SKILL 78).
- **TODO-028** (lokalizace EN/SK): Milan: „Cílím na Čechy, ale přišlo mi fajn mít i překlady.“ Zůstává ⏸ na později.
- **TODO-275** (peněženka u transakcí z účtenek): v S25 padl nápad přiřazovat peněženku podle posledních 4 číslic karty z účtenky. Zatím jen nápad.
- **TODO-321** (revize kategorií): podklad `kategorie.md` je připravený a čeká na Milanovo rozhodnutí.

### Nové úkoly Session 25

### TODO-323 · Ikony – grafické ztvárnění **(Session 25)**
- **Popis:** Milan u karty výrobku (v11.57): „Jen ty ikony budeme muset lépe ztvárnit graficky.“ Emoji v kartách a menu nahradit jednotnou SVG sadou (stejná tloušťka čáry, barvy z motivu). Nejdřív poslat vzorky ke schválení.
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Otevřené

### TODO-324 · ➕ Přidat doklad bez účtenky **(Session 25)**
- **Popis:** V 📎 Doklady založit doklad, který není účtenka ze skenu (záruční list, faktura, smlouva), s fotkou, zárukou a poznámkou.
- **Priorita:** 🟢 P3 · **Stav:** ⏸ Čeká na Milanovo potvrzení

### TODO-325 · Odhad příjmů v Měsíčním reportu i mimo šablony **(Session 25)**
- **Popis:** Zbytek z TODO-317. Odhad příštího měsíce bere příjmy jen ze šablon, takže příspěvky a další pravidelné příjmy mimo šablony chybí. Napojit na logiku Příštího měsíce (úrovně jistoty 🟢/🟡).
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Otevřené

### TODO-326 · 🤖 Navrhnout název výrobku (volitelné) **(Session 25)**
- **Popis:** Milan: zkratku z účtenky do názvu nepřebírat, „jedině by AI musela přeformulovat název bez zkratek a značek, nebo ponechat úpravu na uživateli“. Volitelné tlačítko u pole „Obal – CZ popisek“, které z účtenky, značky a balení navrhne název. Uloží se až po potvrzení.
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Otevřené (nápad)

### TODO-327 · Zrychlení načítání appky **(Session 25)**
- **Popis:** Probírané v S25 (načítání modulů a dat). Milan: „To zrychlení zatím taky nedělej.“
- **Priorita:** 🟢 P3 · **Stav:** ⏸ Odloženo Milanem

### TODO-328 · Zkrátit dlouhé MD soubory bez ztráty obsahu **(Session 25)**
- **Popis:** `bugs.md` (~180 kB), `todo.md` (~130 kB), `decisions.md` (~110 kB), `features.md`, `architecture.md` jsou příliš dlouhé pro čtení na začátku session a zaplňují Projekt (95 %). Návrh: staré sekce sessions přesunout beze změny do `doc/archiv/` a v hlavních souborech nechat jen aktuální stav (otevřené úkoly, platná rozhodnutí, poslední 2–3 sessions) s odkazy do archivu.
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Návrh, čeká na Milanovo schválení (nic se nemaže, jen přesouvá)

### TODO-329 · Řádek „Průměr uživatelů FinanceFlow" na kartě výrobku **(Session 25)**
- **Popis:** Na kartě výrobku je srovnání s ČSÚ („průměrná domácnost") a „ty". Třetí řádek by byl komunitní průměr z anonymních souhrnů, stejně jako Ceny v kraji jen od 3 lidí (ADR-189).
- **Priorita:** 🟢 P3 · **Stav:** ⏸ Později

### TODO-330 · Ověřit `FIREBASE_SERVICE_ACCOUNT` ve workeru **(Session 25)**
- **Popis:** Na proměnné stojí rate limiting, tarif (FIX-425), `/ceny` a `/report-ai`. Ověřit v Cloudflare, že je nastavená a platná.
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Otevřené (Milan)

### TODO-331 · Google Play – zbývající kroky **(Session 25)**
- **Popis:**
  - vývojářský účet
  - testovací účet pro recenzenta
  - IČO a jméno v `legal.html`
  - potvrdit dobu uchování 3 roky
  - druhý otisk `assetlinks.json` (TODO-301)
  - screenshoty

  Texty a stránka pro smazání účtu jsou hotové (`google-play.md` v3, `smazani-uctu.html`, v11.45).
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Otevřené (Milan)

### TODO-332 · Vyzkoušet v provozu v11.31–v11.57 **(Session 25)**
- **Popis:**
  - **Sync (v11.52):**
    - účtenka na telefonu a současná úprava jiné na PC
    - rozepsaný formulář během synchronizace
    - offline zápis a restart offline
  - **Analýza účtenek:**
    - čekací okno a Zrušit
    - Zpět na telefonu
    - 📦 Moje výrobky
    - karta výrobku se třemi názvy a fotka českého popisku
    - Ceny v kraji (od 3 lidí)
    - 📐 Statistika položek
    - Doklady a úložiště
  - **Ostatní:**
    - AI komentář reportu
    - smazání účtu na testovacím účtu
  - **Nasazení:** pořadí podle `Summary_s25.md`
- **Priorita:** 🔴 P1 · **Stav:** ⬜ Otevřené (Milan)

### Stále otevřené z dřívějška
TODO-301 · TODO-318 (vodopád v appce) · TODO-319 (⏸) · TODO-320 (⏸) · TODO-321 · TODO-272, 273, 274, 275.

## Dodatek v11.58–v11.60 (2026-10-09 večer) **(Session 25)**

### Upřesnění
- **TODO-323 · Ikony** · 🟡 částečně hotovo (v11.58). Vlastní SVG sada ve stylu B (obrys + jemná výplň), Milan vybral B. Ikony jsou na kartě výrobku, v Mapě položek, v Mých výrobcích, ve Zdražování → Podle výrobků a v Za co utrácíš. **Zbývá:** záložky Analýzy účtenek, okno skeneru, Inflace, tištěný report a ikony dalších podkategorií (drogerie a další).
- **Zamítnuto Milanem:** upozornění „málo dat“ a výpis měsíců u „Tvůj podíl“ v kartě výrobku („nemusíš“). Stačilo vysvětlení, jak se období počítá.

### TODO-333 · Jedna karta výrobku všude **(Session 25)**
- **Popis:** Mapa položek, 📦 Moje výrobky i okno skeneru dnes ukazují dvě různé karty, které umí různé věci. Cíl je jedna komponenta Karta výrobku, ve které jsou tlačítka vždy na stejném místě:
  - u EAN: Vyfotit kód / Ze souboru,
  - u obalu: Vyfotit / Opsat,
  - u živin: Vyfotit tabulku / Z galerie / Zadat ručně, i když živiny už jsou.

  Výrobek, který ještě není na účtence, má v Mých nákupech „zatím nepřiřazen“ a tlačítko 🔗 Přiřadit. Kartu půjde založit nebo upravit vždy, nejen u kódu, který databáze nezná.
- **Tok (Milan):** sken EAN → naše databáze a Open Food Facts → nenalezeno → uživatel založí kartu → přiřazení k účtence + alias → admin schválí.
- **Priorita:** 🟡 P2 · **Stav:** ⏸ Milan si to promyslí

### TODO-334 · Schvalování nových karet adminem **(Session 25)**
- **Popis:** Admin schvaluje jen založení nové karty a změnu názvu (ADR-206). Ostatní změny (živiny, fotky, značka) jen vidí v přehledu, protože by je nestíhal. Karta je k dispozici hned po založení. Admin dostane záložku „Nové výrobky ke schválení“ s akcemi schválit / opravit / zamítnout a schválená karta štítek „✓ ověřeno“.
- **Otevřené:** jestli do schválení ostatní uvidí kartu se štítkem „neověřeno“, nebo ji uvidí jen autor.
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Navazuje na TODO-333

### TODO-335 · Fotka obalu a živin (AI) i u položky bez kódu **(Session 25)**
- **Popis:** Od v11.60 jde u položky bez kódu všechno opsat ručně do osobní karty. Fotka s AI ale funguje jen s kódem, protože výsledek ukládá worker ke kódu. Doplnit do workeru režim, který výsledek jen vrátí a appka ho uloží do osobní karty.
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Nápad

## Dodatek v11.61 (2026-10-10) **(Session 25)**

- **TODO-333** ✅ **hotovo v11.61:** jedna karta všude, každé políčko upravitelné, štítek zdroje (ADR-207, ADR-208).
- **TODO-334** ⏳ **stále otevřené:** schvalování NOVÉ karty adminem (ADR-206).
  - Dnes se nová karta uloží hned pro všechny a loguje se v `community/eanKartyLog`, ale admin nemá frontu ke schválení.
  - Otevřená otázka: vidí ostatní neschválenou kartu (se štítkem „neověřeno“)?
- **TODO-336** 🆕 **zápis schválených karet do Open Food Facts** (Milan: „můj záměr byl přidat české výrobky do databáze OFF“).
  - OFF má rozhraní pro zápis (účet aplikace). Posílat jen admin-schválené karty: český název, značku, gramáž, živiny, fotku obalu.
  - Podmínky: obsah je veřejný pod otevřenou licencí, u fotek souhlas uživatele (zaškrtávátko), nikdy osobní údaje.
  - Navazuje na TODO-334.
- **TODO-337** 🆕 **„Obal – přední strana“ u výrobku s kódem** je dál osobní (nebo z fotky).
  - Zvážit, zda ruční opis posílat adminovi jako návrh názvu (jako CZ popisek), aby ho viděli i ostatní.

### TODO-338 · Vyzkoušet v provozu v11.58–v11.61 **(Session 25)**
- **Nasazení:** worker → GitHub. Pravidla DB beze změny.
- **Vyzkoušet:**
  - ikony v kartě a seznamech (v11.58),
  - Měsíční report – body a zarovnání (v11.59),
  - karta výrobku bez kódu – políčka a živiny (v11.60),
  - karta s kódem:
    - oprava značky / Nutri-Score / složení,
    - štítky 🌍/🇨🇿,
    - „Open Food Facts uvádí“,
  - 📦 Moje výrobky → karta (i výrobek bez účtenky),
  - po skenu „📇 Otevřít celou kartu“,
  - admin „🔄 Načíst znovu“.
- **Priorita:** 🔴 P1 · **Stav:** ⬜ Otevřené (Milan)

### TODO-339 · Admin: přehled ručních úprav karet a vrácení změny **(Session 25, návrh)**
- **Popis:** Úpravy políček platí bez schválení (ADR-206), takže proti chybám a vandalismu chybí pojistka.
  - Admin → Mapa položek → Čárové kódy: seznam posledních úprav z `community/eanUpravyLog` (políčko, stará → nová, kdy).
  - Tlačítko „↩ Vrátit“.
  - Případně limit úprav na uživatele a den.
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Návrh

### TODO-340 · Hromadná obnova starých karet **(Session 25, návrh)**
- **Popis:** Výrobce, původ a obal (FIX-447) se doplní až při další obnově karty, tedy až po 90 dnech a jen při skenu.
  - Admin tlačítko „Doplnit z Open Food Facts všechny karty“: worker je projde postupně a s ohledem na limity OFF a jen doplní (ADR-207).
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Návrh

### TODO-341 · Úplnost karty v 📦 Moje výrobky **(Session 25, návrh)**
- **Popis:** Místo štítků „bez živin“ a „bez českého názvu“ ukázat, kolik políček karty je vyplněno (např. 9/14), a filtr „Chybí údaje“ řadit od nejméně úplných. Motivuje doplňovat.
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Návrh

### Plán na další session (stav k v11.61)
1. **Nejdřív Milan:**
   - TODO-338 + TODO-332 (vyzkoušet v provozu, nálezy poslat),
   - TODO-330 (`FIREBASE_SERVICE_ACCOUNT`),
   - TODO-331 (Google Play).
2. **Rozhodnout a postavit:**
   - TODO-334 schvalování nové karty (otázka: vidí ostatní neschválenou kartu se štítkem „neověřeno“?),
   - pak TODO-336 zápis schválených karet do Open Food Facts.
3. **Pojistka k úpravám bez schválení:** TODO-339.
4. **Údržba:** TODO-328 zkrácení MD souborů (Projekt je skoro plný – čeká na schválení).
5. **Menší:**
   - TODO-335 AI fotka u položky bez kódu,
   - TODO-337 přední strana obalu jako návrh adminovi,
   - TODO-340, TODO-341,
   - zbytek TODO-323 (ikony mimo kartu).
6. **Odloženo Milanem:**
   - TODO-327 zrychlení,
   - TODO-028 překlad,
   - TODO-324, 325, 326, 329, 321.

## Session 26 – průběžně (2026-10-13) **(Session 26)**

### TODO-342 · Chytré překreslování stránek („C-lite“) **(Session 26)**
- **Popis:** Appka dnes při každé změně dat překreslí celou stránku (`innerHTML`). Rozepsané políčko tím zmizí, a proto S25 zavedla brzdu překreslování (`ffRenderBezpecne`). Brzda způsobuje prodlevu: změna se ukáže až po dopsání (od v11.74 nejvýš 60 s, s tlačítkem „🔄 Ukázat změny“).
- **Řešení:** knihovna pro rozdílové překreslení DOM (morphdom, ~700 řádků). Stránka dostane nový obsah, knihovna změní jen to, co je jinak. Políčko, do kterého se píše, zůstane včetně textu, kurzoru a otevřené klávesnice.
  - Vyměnit kreslení na hlavních místech stránek, ne na všech 650 místech `innerHTML =` (43 souborů). Odhad pár desítek míst, ~300–600 řádků, 2–3 verze.
  - Postupně po obrazovkách, nejdřív Transakce a Analýza účtenek. Každou ověřit v Chromiu na šířce telefonu.
  - Pak zrušit brzdu, kromě editoru účtenky (vlastní koncept `_editReceipt`).
- **Proč ne varianta A** (zapamatovat a vrátit text po překreslení): u seznamů se změněným pořadím by se text mohl vrátit do jiného řádku, u zmizelého políčka by nebylo kam. Milan: „jen pokud si jsi jistý“ → nejistý, zamítnuto.
- **Proč ne varianta C** (přepis na komponenty): ~62 000 řádků JS, dotkl by se 30–40 tisíc řádků, desítky verzí, vysoké riziko.
- **Doplněk B (koncept v telefonu):** rozepsaná účtenka / kategorie / karta přežije i pád appky („Máš rozepsanou účtenku z 16:20 – obnovit?“). Navazuje.
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Otevřené (Milan: „zapiš jako todo“)

---

# Session 26 (2026-10-10 až 2026-10-16) · v11.62 → v11.83 **(Session 26)**

> Přehled session v `doc/Summary_s26.md`. Sekce „Session 26 – průběžně“ výše (TODO-342) platí dál.

### ✅ Uzavřeno v Session 26
| ID | Co bylo hotovo |
|---|---|
| TODO-334 | Nové karty od uživatelů – **bez schvalování** (rozhodnutí Milana), admin vidí přehled zájmu a může 🔒 zamknout spojení zkratka → kód (v11.68, ADR-210) |
| TODO-333 | ⚠️ Upraveno (v11.82, ADR-220): Nutri-Score už ručně upravit nejde, prázdná pole s kódem se doplňují na Open Food Facts, Dovozce jen když je známý |
| TODO-267 | Složka „za čas“ z pásky – rozdělena na Příplatky (So+Ne, noční, svátek) a Přesčas (v11.78) |

### TODO-343 · Push v11.62–v11.83, nasazení pravidel a smazání výplatnic z repa **(Session 26)**
- **Popis:** 22 commitů na `dev` je jen lokálně. Push potřebuje Milanův PAT (CLAUDE.md „vždy vyžádat“).
  - Firebase: nasadit `database.rules.json` z **v11.68** (`community/eanZamky`, admin čte `eanKartyLog`) – jinak zámek od admina hlásí 401/403.
  - Z repa smazat `vyplatnice-import.json` (skutečné výplatnice, repo je čitelné anonymně) – čeká na Milanův souhlas.
- **Priorita:** 🔴 P1 · **Stav:** ⬜ Čeká na Milana

### TODO-344 · Vyzkoušet v provozu v11.62–v11.83 **(Session 26)**
- **Popis:** Osa života (poznámky, rozsah), automatické přiřazení kódů, gramáž a živiny v nákupu, zámek admina, report v novém vzhledu, editor účtenky (Historie, zaokrouhlení, hromadná kategorie, vratné lahve, sloupec Celkem), okna „Uložit změny?“, podezřelé páry za všechny měsíce, Doklady filtr, Výplatnice (import přes AI, megagraf, otázky, daně, přivýdělek, roční zúčtování), Kalendář (odhad z pásky, simulace, paragraf, dovolená), karta výrobku (živiny, Open Food Facts, oprava názvu).
- **Priorita:** 🔴 P1 · **Stav:** ⬜ Otevřené (Milan)

### TODO-345 · Predikce výplaty v Příštím měsíci a Do výplaty **(Session 26, Milanův nápad)**
- **Popis:** Příští měsíc odhaduje výplatu mediánem příjmů za 6 měsíců – nezná přesčasy, dovolenou ani svátky. Místo něj odhad z pásky + kalendáře (`vyplOdhadMesice`, ADR-216) za předchozí měsíc, štítek „🧾 z výplatnice + kalendáře“; Do výplaty před výplatou „čeká se ≈ X Kč“.
  - Hlídat dvojí započtení se skutečnou transakcí (⭐ Hlavní zdroj příjmů).
- **Odhad:** ~1 verze · **Priorita:** 🟡 P2 · **Stav:** ⬜ Návrh (Milan: „co myslíš?“ – čeká na „ano“)
- **🔗 Cross-reference:** `decisions.md` ADR-216, ADR-217

### TODO-346 · Kontrola výplatnice proti kalendáři **(Session 26, návrh)**
- **Popis:** Po importu pásky porovnat zaplacené hodiny přesčasu, nocí, víkendů a svátků (zpětně z Kč ÷ sazba, `vyplHodinyZPasky`) s Pracovním kalendářem toho měsíce a upozornit na rozdíl („v kalendáři 3 noční směny, na pásce zaplacené 2“).
- **Priorita:** 🟡 P2 · **Stav:** ⬜ Návrh

### TODO-347 · Kalibrace odhadu výplaty podle skutečnosti **(Session 26, návrh)**
- **Popis:** Když přijde páska za odhadnutý měsíc, porovnat odhad se skutečností po položkách a upravit sazby prémií a mobility (Kč na odpracovanou hodinu). Milan čeká za listopad ~27 000 Kč, model ~31 800 Kč – první skutečná páska ukáže, kde se model mýlí.
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Návrh · **🔗** TODO-345

### TODO-348 · Hlídání slev z letáků **(Session 26)**
- **Popis:** Nákupní seznam už hlídá cenu a % slevy, ale jen nad komunitními cenami z účtenek (sleva se ukáže, až ji někdo koupí). Lepší zdroj:
  - **Kupi.cz** (od 2014 ve skupině Seznam) – veřejné API nemá, data letáků jsou jejich → jen se souhlasem (ADR-221). Kontakt přes web kupi.cz / Seznam. Kdyby API dali: párování přes EAN, jinak normalizovaný název + obecný název z taxonomie + značka + gramáž, cena za kg/l, potvrzení uživatelem (jako zámek / aliasy).
  - **Open Prices** (Open Food Facts) – otevřená databáze cen s API, v ČR zatím málo dat; naše účtenky by mohly přispívat.
- **Priorita:** 🟢 P3 · **Stav:** ⬜ Čeká na kontakt s Kupi

### TODO-349 · Skutečné AI na otázky k výplatám **(Session 26, odloženo)**
- **Popis:** Bubliny „❓ Zeptej se svých výplat“ dnes počítá appka (ADR-219). Volná otázka na AI by potřebovala nový endpoint ve workeru (souhrn pásek bez osobních údajů, kontrola čísel jako u `/report-ai`).
- **Priorita:** 🔵 Nice-to-have · **Stav:** ⬜ Odloženo (worker se teď nemění)

### Plán na další session (stav k v11.83)
1. **Milan:** TODO-343 (PAT, pravidla v11.68, smazání výplatnic), TODO-344 (vyzkoušet), první páska za listopad → TODO-347.
2. **Postavit:** TODO-345 predikce výplaty, TODO-346 kontrola pásky proti kalendáři.
3. **Větší:** TODO-342 C-lite překreslování.
4. **Čeká:** TODO-348 Kupi, TODO-349 AI, TODO-328 zkrácení MD.

---

# Session 26 · pokračování (2026-10-16 až 2026-10-18) · v11.84 → v11.89 **(Session 26)**

- ✅ FIX-475 / FIX-476 – VT a NT v odečtu, úprava a mazání odečtů (v11.84).
### TODO-350 · Měřidla: zapsat historii a vyúčtování, porovnat s dodavatelem · P2 · Milan
- **Popis:** 📋 Víc odečtů najednou (historie z innogy), ⚙️ Fakturační období začíná 30. 5., zapsat poslední vyúčtování (spotřeba + celková cena), zkontrolovat napojení záloh. Pak porovnat odhad s aplikací dodavatele (1 508 kWh, nedoplatek 368 Kč).
### TODO-351 · Panely v kartě i u dalších oken (vzor ADR-223) · P3
- **Popis:** Vozidla / tankování a další moduly s vyskakovacími okny převést na panel v kartě se zapamatováním rozepsaných polí. Navazuje na TODO-342.
### TODO-352 · Měřidla ↔ opakované platby ↔ transakce · P2 · Milan (návrh)
- **Popis:** záloha nastavená v měřidle vytvoří opakovanou platbu (šablonu) s vazbou `energie: {meridloId, typ: 'zaloha'}`; z ní vznikají transakce s vazbou (auto, nebo jen připomenutí při importu z banky), měřidlo je čte. Doplatek / přeplatek z vyúčtování v měřidle nabídnout zapsat rovnou do transakcí (z detailu už jde). Pravidlo: jediný zdroj peněz = transakce; při importu z banky se platba páruje, nevzniká druhá. Čeká na odpověď Milana (zálohy z banky, nebo ručně / automaticky?).
- ✅ TODO-352 – zálohy z měřidla jako opakovaná platba (v11.86).
### TODO-353 · Účtenka z benzínky → tankování ve Vozidlech · P3 · Milan (návrh, „nechci to komplikovat“)
- **Popis:** položka účtenky s litry (EVO 95 · 22,27 l · 988,40 Kč) by mohla nabídnout „⛽ Zapsat jako tankování“ (vozidlo, tachometr) na transakci účtenky – pak ruční transakce není potřeba. Zatím jen detekce duplicity (FIX-481).
- ✅ TODO-353 – tankování z účtenky z benzínky (v11.88).
### TODO-354 · FinanceFlow Inbox: první sestavení a test na telefonu · P1 · Milan
- **Popis:** vytvořit GitHub repo `bcmilda/financeflow-native` (nebo dodat PAT), nechat GitHub Actions sestavit APK, nainstalovat, propojit, vyzkoušet s reálnou platbou. Nasadit pravidla DB v11.89 a web v11.89 dřív. Pak doplnit parsery podle skutečných textů notifikací tvých bank.
### TODO-355 · Monte Carlo v simulacích · P2 · návrh
- **Popis:** rezerva (pravděpodobnost, že vystačí N měsíců), FIRE / investice (rozptyl výnosů), vyúčtování energií (interval nedoplatku), Do výplaty (pravděpodobnost, že peníze vystačí). Výsledek jako pásmo 10–90 %, ne jedno číslo.

### TODO-354 · ⏸ pozastaveno (18. 10.) – viz TODO-357
- APK FinanceFlow Inbox se nestaví a repo `financeflow-native` se pro Inbox nezakládá: jméno i úloha patří nativní appce n0.2 (Session N1). Rozhodne TODO-357.

### TODO-356 · 🧮 Kalkulačky – jedna stránka, která se bude rozvíjet · P1 · Milan (18. 10.: „ano, jedna stránka“)
- **Cesta:** menu → 🧮 Kalkulačky (nová stránka; 🔮 Finanční simulace života na ni odkáže).
- **Princip:** karty pod sebou. Každá se předvyplní z tvých dat (výdaje, příjmy, výplatnice, Vozidla, Měřidla, kategorie). Hodnoty jde ručně změnit. Výsledek je pásmo (Monte Carlo, TODO-355) – vějíř 50 % / 90 % kolem mediánu – a jedna věta „co to znamená“.
- **První tři karty:**
  1. **🛟 Rezerva:** na kolik měsíců vystačí úspory bez příjmu (rozptyl skutečných měsíčních výdajů) + pravděpodobnost, že vydrží 3 / 6 měsíců.
  2. **🚬 Cena zlozvyku:** výdaje za vybrané kategorie / položky účtenek (alkohol, tabák, sázky, energy drinky…) za rok a od začátku dat, přepočet na dny práce (čistá hodinovka z výplatnic) a „kdyby se investovalo“ (pásmo).
  3. **📅 Do výplaty s pravděpodobností:** zbývající peníze ÷ dny do výplaty, rozptyl denní útraty → „s 85 % vyjdeš, v nejhorších 10 % chybí X Kč“.
- **Další karty (backlog):** FIRE / kdy budu finančně nezávislý, hypotéka vs. nájem, auto vlastní vs. leasing (Kč/km z Vozidel), penzijko + DIP (státní příspěvek, odpočet), inflace úspor, finanční replay (samostatně).
- **Technicky:** nový modul `js/kalkulacky.js`; Monte Carlo jako čistá funkce (`mcSimuluj(n, krok)` → percentily) s pevným seedem v testech; graf vějíře (SVG, pravidla grafů – osa, mřížka, tabulka pod grafem).
- **Hotovo, když:** tři karty fungují na skutečných datech, výsledky jsou testované a stránka je zkontrolovaná na šířce telefonu.

### TODO-357 · FinanceFlow Inbox vs. nativní appka n0.2 – rozhodnutí · P1 · Milan
- Session 26 (web) postavila Inbox (companion appka + 📥 Doručené), Session N1 zároveň rozhodla, že nativní appka zapisuje oznámení **rovnou do Transakcí** a bez kategorie (N-005, N-008). Dvě cesty ke stejné věci.
- **a)** Inbox zrušit – v další verzi webu sekci 📲 schovat, pravidla `inbox*` nechat nebo odebrat. **b)** Inbox nechat jako lehkou alternativu bez celé nativní appky.
- Doporučení: **a)**, převzít do n0.2 jen pravidlo „sken převezme platbu“ a filtr citlivých oznámení.

### TODO-357 · ✅ rozhodnuto (18. 10. večer, Milan) – varianta b), ADR-232
- Inbox pokračuje jako nadstavba webu. TODO-354 se obnovuje.

### TODO-354 · ▶ obnoveno (18. 10. večer) – repo `bcmilda/financeflow-inbox`
1. Milan založí na GitHubu prázdné repo `financeflow-inbox` (bez README).
2. Claude ho připojí k session, nahraje kód a GitHub Actions sestaví APK; chyby sestavení opraví.
3. Milan stáhne APK (Actions → Artifacts), nainstaluje, propojí kódem, testovací platba.

---

# Session 27 (2026-10-19 až 2026-10-24) · v11.90 → v12.10 **(Session 27)**

## ✅ Dokončeno v Session 27
- [x] TODO-356 🧮 Kalkulačky – stránka, karty Rezerva, Cena zlozvyku, Do výplaty – **(Session 27, v11.90)**
- [x] TODO-355 Monte Carlo (`mcSimuluj`, pevný seed, vějíř) – **(Session 27, v11.90)**
- [x] TODO-354 FinanceFlow Inbox – APK z `bcmilda/financeflow-inbox` (0.1.2), propojení a platby z banky fungují (23. 10.), odkaz na APK ve webu (v11.91) – **(Session 27)**
- [x] TODO-301 otisk podpisového klíče Google `9B:9C:F1:73:…` v `.well-known/assetlinks.json` vedle nahrávacího `48:12:…` – **(Session 27)** ⚠️ po nasazení ověřit, že se appka z Play otevře bez adresního řádku
- [x] Ruční účtenka, karta podle kódu (FIX-485), název z kódu pod položkou, víc druhů u zkratky, Zeptej se svých dat, Čistý majetek a Rezerva ke konci měsíce, 📜 Změny půjčky, splátka ze šablony snižuje Zbývá, Stejné se stejným, Doručené v2, 🏪 Trend obchodů, jednotky, oprava názvu v kartě, předělané Přeřadit, pasti, katalog nákupního seznamu – v11.91–v12.10, podrobně `features.md` a `Summary_s27.md`

## Aktualizace existujících **(Session 27 update)**
- **TODO-343:** push dělá Milan sám přes GitHub Desktop (session nemá do repa zápis, připojení repa Milan odmítl). Lokálně 24 commitů v11.90–v12.10. `vyplatnice-import.json` z repa pořád čeká na souhlas.
- **TODO-345 / TODO-346** (výplata) – v S27 nezačato, přesun do S28.
- **TODO-350 / TODO-352** (Měřidla) – beze změny.

## Nové úkoly **(Session 27)**

### TODO-358 · 🔗 Spojit s… – karty bez kódu ručně · P2 · Milan (návrh přijat ve směru, stavba nepotvrzena)
- **Cesta:** Analýza účtenek → 🗺️ Mapa položek → karta → 🔗 Spojit s…
- **Princip:** vybrat jinou svou kartu, zvolit hlavní název (např. „Brambory konzumní“), zkratky zůstanou jako aliasy; appka si zapamatuje zkratku → kartu, další účtenky padnou do karty. Text účtenky se nemění. Žádné automatické slučování podle obecného názvu (ADR-244).
- **🔗 Cross-reference:** `decisions.md` ADR-244, FIX-485.

### TODO-359 · 🤖 AI návrh zařazení pro frontu „Mimo taxonomii“ · P2 · návrh
- Admin → Mapa → fronta → „🤖 Navrhnout zařazení“ (dávka ~50): AI dostane zkratku, obchod, cenu, gramáž a vybere obecný název JEN ze seznamu taxonomie (jako `eanObohat` u kódů), nebo „nevím“. Admin ✅ / ✏️ / ✕, „Potvrdit vše“ → `community/productMap`.
- **Zamítnuté (Milanova otázka):** zůstanou Mimo taxonomii, příště se nenabídnou; admin je může zařadit sám.
- Vyžaduje endpoint ve workeru. Volitelně stejná kontrola položek zařazených „🧭 podle názvu“.

### TODO-360 · Karta výrobku bez kódu – vlastní zařazení a jednodušší karta · P3 · Milan promyslí
- Milan: „karta bez kódu by měla mít jiné zařazení, např. Vážená nebo Bez kódu“. Bez kódu se Značka, Výrobce, Obal, Složení, Nutri-Score nikdy samy nedoplní → zvážit kratší kartu (název, zařazení, názvy z účtenek, nákupy, rozpočet) + „▮▮ Přiřadit čárový kód“.

### TODO-361 · Revize kategorií + ☕ Sledovaná témata · P2 · čeká na Milanův `categories.json`
- Dokončit podle `doc/kategorie.md` (S25 rozhodnutí v paměti backlogu). Otevřené: sledování kávy napříč místy (obchod, kavárna, benzínka, restaurace) – výběrová kategorie vs. „Sledovaná témata“ jako vrstva nad kategoriemi a položkami.

### TODO-362 · Inbox – dokončení · P2
- Doručené načítat samy při otevření Importu z banky (dnes jen 🔄 Načíst).
- Pravidlo DB: tvar ID `users/$uid/inbox/$id` (`$id.matches(/^n[0-9]+_[0-9a-f-]+$/)`).
- Inbox na Google Play (ověřený vývojář, vlastní podpis, Data safety) kvůli varování Play Protect.

### TODO-363 · Google Play – web (TWA) · P1 · Milan
- Interní testování: verze 1 (1.0.0.0) nahraná 23. 10., automatická ochrana vypnutá (balík minSdk 23).
- **Příští balík:** minSdk 24, stejný `signing.keystore`, versionCode 2. `signing.keystore` a `signing-key-info.txt` NIKDY do repa.
- Hlavní panel: Data safety, účet pro kontrolora (`google-play.md`), screenshoty, feature graphic. Produkce vyžaduje 12 testerů po 14 dní.

### TODO-364 · `legal.html` – doplnit provozovatele · P1 (před produkcí na Play) · Milan
- Tři místa `[DOPLŇ]`: jméno / IČO / sídlo provozovatele, pravidla vrácení peněz a délka předplatného.

### TODO-365 · Vyzkoušet v11.90–v12.10 na skutečných datech · P1 · Milan
- Ověřeno jen v testovacím prostředí (186 sad testů + Chromium na zkušebních datech). Hlavně: Report strana 3 (obchody) se vejde, Penny / EVO 95 se nerozpadají, jednotky v seznamu položek, okno Přeřadit, oprava názvu v kartě, našeptávač nákupního seznamu, Splátkový kalendář, Rezerva ve skóre.

### TODO-366 · Úklid komunitního katalogu `catalog/items` · P3 · jen na přání Milana
- Staré dvojice klíčů (S9 názvy, klíče před S23) jsou po v12.10 neviditelné. Úklid = admin skript sloučení podle `nakupNormKey`.

### TODO-367 · Import z banky ↔ splátka půjčky · P3 · až na to Milan narazí (ADR-234)
- Importovaná splátka se s půjčkou nepropojí (`debtId`), půjčka musí existovat před importem.

### TODO-368 · Sjednotit starou rezervu v `obrazDopadStylu` s `_s3Rezerva` · P3

### TODO-369 · Položky z účtenky restaurace při skenu · P3 · nalezeno
- Odhad podle názvu dá „Švestka 0,5“ ovoce a „Kečup“ potraviny i u účtenky z restaurace. Přeřazení je od v12.09 vynechává.

### TODO-370 · Práh komunity pro automatické přiřazení kódu (2 různí lidé) · P3 · odloženo (Milan: „zatím ne, zapsat“)
- Dnes stačí 1 hlas. Návrh: automaticky až od 2 lidí, do té doby návrh na klepnutí. Admin zámky mají přednost.

### TODO-371 · Obecné názvy bez 📷 a bez komunitního kódu · P3 · odloženo
- Milan se bojí chybného označení obecného názvu. Budoucí směr: obecné karty bez EAN (rajče, rohlík) s živinami.

## Další kroky (start Session 28)
1. **Ověřit** v11.90–v12.10 (TODO-365), podle nálezů opravit.
2. **Postavit:** TODO-358 Spojit s…, TODO-361 revize kategorií (až přijde `categories.json`).
3. **Play:** TODO-363, TODO-364.
4. **Výplata:** TODO-345, TODO-346.

## Dodatek Session 27 · v12.11–v12.12 (2026-10-25 až 2026-10-26) **(Session 27)**

- [x] TODO-358 🔗 Spojit s… – **(Session 27, v12.12)**
- [x] Analýza účtenek od vybraného měsíce (Statistiky, Trend, Slevy, Statistika položek, Srovnání ČR, Nákupní DNA) – **(Session 27, v12.11–v12.12)**, ADR-248
- [x] Report: strana Obchody (3 největší / 3 nejmenší nákupy, srovnání s minulým měsícem) – **(Session 27, v12.12)**, ADR-250
- [x] Kurzy měn → 💱 Převodník; Narozeniny → druh (narozeniny / svátek / výročí) a věk z roku – **(Session 27, v12.11)**, ADR-251

### TODO-372 · 🧭 Za co utrácíš → rozkliknout podkategorii a vidět útratu po měsících · P2 · Milan (zhodnoceno 26. 10.)
- **Cesta:** Analýza účtenek → 📊 Statistiky → 🧭 Za co utrácíš → klepnutí na řádek (Pečivo, Ovoce…).
- **Zhodnocení: jde to a není to velké (jedna verze).**
  - Data už jsou: `taxUtrataPodkategorie` má u každé položky podkategorii (`podId`) i datum → stačí ji sečíst po měsících.
  - **Návrh:** řádek se rozbalí přímo v kartě (otevřený vždy jen jeden): sloupcový graf **12 měsíců končících vybraným měsícem** (osa, mřížka, Ø čára, hodnota klepnutím), pod ním tabulka měsíc × Kč a top 3 obecné názvy v měsíci; odkaz „📐 Otevřít ve Statistice položek“ s filtrem podkategorie (filtr `pod` a vývoj po měsících tam už existují).
  - **Pozor:** položky mimo taxonomii se nezapočítají (stejně jako dnes v kartě); výpočet zařazení (`rpMapaNavrh`) je drahý → spočítat jednou pro všechny položky a držet v paměti do dalšího překreslení.
  - **Hotovo, když:** graf pro libovolnou podkategorii, test (součet měsíců = částka „Vše“ za stejné období), kontrola na šířce telefonu.

### TODO-373 · Grafy → 🏪 Obchody: rok podle vybraného měsíce · P3 · nalezeno při auditu
- Záložka v Grafech počítá aktuální rok do dnešního měsíce a rok si drží sama (karta v Učení se od v12.11 řídí měsícem nahoře). Sjednotit, jen pokud to Milan bude chtít.

### Audit „počítá stránka z vybraného měsíce?“ **(Session 27, 25. 10.)**
- Z vybraného měsíce: Dashboard, Transakce, Statistiky (stránka), Grafy, Report, Analýza účtenek (od v12.11–v12.12).
- Záměrně od dneška: Kalkulačky (šipky skryté), Budoucí platby, Radar → Do výplaty, Příští měsíc, Narozeniny (odpočet dní).
- Celá historie (záměr): Mapa položek, Zdražování, Doklady, Historie, Moje výrobky, „Co se aplikace naučila“, Pravidelně nakupuješ.


---

# Session 28 (2026-10-26 až 2026-11-06) · v12.13 → v12.38 **(Session 28)**

- [x] TODO-372 🧭 Za co utrácíš → rozklik po měsících – **(Session 28, v12.19)**
- [x] Audit výpočtů S28 body 1–14, 16–23 – **(Session 28, v12.25–v12.38)**, přehled v `bugs.md`
- [x] Rozpis záloh, návrh zálohy, přepínač měřidel, propojení transakcí – **(v12.17)**; první splatnost šablon – **(v12.19)**; Sledovaná témata – **(v12.20)**
- [x] Transakce účtenky rozdělená podle kategorií položek (staré i nové účtenky) – **(v12.35)**, ADR-265

### ✅ TODO-374 · HOTOVO v12.42–v12.43 (S28/S29) · Editor naskenované účtenky – varianta B (vývoj dnešního editoru) · P1 · Milan (6. 11.)
- **Cesta:** Analýza účtenek → sken / 🧾 Historie → ✎ účtenka.
- Návrh v Design artefaktu „Editor účtenky – návrh“ (řádek B: B1 editor, B2 názvy, B3 platba; B4 = nový návrh 6. 11.). Milan: „spíše varianta B“, zachovat podstatu a funkce, obohatit (modré tagy celé účtenky, téma celé účtenky, „kam se účtenka zapíše“).
- **Otázka Milana:** v tabulce položek ukázat slevu a částku po slevě – ale nepřeplnit. Návrh B4: sleva jen u zlevněné položky jako druhý řádek (původní cena přeškrtnutá, −sleva, zaplaceno).
- **Hotovo, když:** Milan schválí návrh, pak stavba po částech s testy (žádná funkce dnešního editoru se neztratí).

### TODO-375 · Zkratka z účtenky vs. vlastní název položky; vybledlá účtenka · P2 · čeká na Milana
- Návrh B2: zkratka doslova (zamčená, páruje), název položky volně přepisovatelný (vazba zůstává), výrobek podle kódu. Prázdný název = zkratka.
- Vybledlá účtenka: AI přečte zkratku špatně → nabídka „podobná známá položka“ (`eanKodPodobny`) a ruční oprava zkratky s pamětí opravy.

### TODO-376 · Úpravy, které se dnes nepropisují · P2 · čeká na Milana
- Datum transakce z účtenky změněné v transakci → zpět do účtenky (dnes jen účtenka → transakce).
- Úprava jedné poloviny převodu (částka / datum) → druhá polovina.
- Úprava rodiče ručně rozdělené platby (částka) → části.

### ✅ TODO-377 · HOTOVO v12.49 (zbývá jen TODO-378, 379, 390 – viz Audit S29) · Pokračování auditu · P1 · příští session (Milan: „zbylý podrobný audit v další session“)
- Inflace z účtenek – samotný výpočet (`_inflCollect`, `_inflCompute`: balení z názvu, medián, slevy, váhy, minimum položek) – vzorec, oficiální metodika, ověření na zkušebních datech.
- Vozidla (mimo spotřebu), AI texty (podklady a ověřování čísel), Komunita (mimo bod 16).

### TODO-378 · Čtyři „míry spoření“ (audit bod 15) · P3 · Milan to chce nejdřív pochopit
- Report (příjmy − výdaje) ÷ příjmy · Skóre převody do spoření ÷ základ · AI rádce kladný zůstatek ÷ příjmy · Komunita (základ − výdaje) ÷ základ. Návrh: „Zbylo z příjmu“ vs. „Aktivně odloženo“.

### TODO-379 · Repo (audit bod 24) · P2
- `.github/workflows/database.rules.json` – stará kopie pravidel (liší se od skutečných), smazat se souhlasem.
- `ai_memory/` (Obsidian, .specstory) ve veřejném repu – rozhodnout, zda přesunout.

### ✅ TODO-380 · HOTOVO v12.47, v12.63 · NutriDatabáze · P2
- Plán v Projektu `claude/PLAN-NUTRIDATABAZE.md` – 4 otázky na Milana + e-mail ÚZEI (podmínky použití dat).

### TODO-381 · Uvítání pro všechny uživatele · P3 · nápad Milana (6. 11.)
- Staré uvítací okno smazáno (v12.38). Nové: jednorázové okno s verzí (`_settings.uvitaniVerze`) nebo oznámení všem. Navrhnout, až bude chtít.

### TODO-382 · Doplnění chybějících zápisů ze šablon za minulé měsíce · P3 · nabídnuto u v12.27, čeká na rozhodnutí

### TODO-383 · Export CSV a rozdělená účtenka · P3
- Část nemá peněženku (drží ji rodič) – v exportu doplnit peněženku rodiče.


---

# Session 28 · dodatek (2026-11-07 až 2026-11-08) · v12.39 → v12.42 **(Session 28)**

- [x] **TODO-374** Editor naskenované účtenky – varianta B – **(Session 28, v12.42)**. Karta položky bez posouvání, tři názvy, sleva u zlevněné položky, „Druh“, modré tagy a poznámka položky, ☑ Vybrat, Celý nákup (tagy, poznámka), Kam se účtenka zapíše. ADR-274.
- [x] **TODO-375** (část) Zkratka z účtenky vs. vlastní název – **(v12.42)**: `it.name` zůstává doslova z účtenky (páruje), vlastní název `it.nazev` zvlášť, návrh AI `it.nazevAI`. **Zbývá:** vybledlá účtenka („podobná známá položka“, oprava zkratky s pamětí).
- [x] **TODO-376** (část) – **(v12.40–v12.41)**: datum transakce = datum účtenky vždy (ADR-272); úprava rodiče ručně rozdělené platby → části (datum, typ, způsob platby, projekt, název, částka poměrem). **Zbývá:** úprava jedné poloviny převodu → druhá.
- [x] Swipe v Transakcích, filtr ceny v Transakcích i v Historii účtenek, oddělovač měsíců v Historii, Není duplikát na mobilu, Revolut „Vám posílá“, ✎ Zapsat ručně do formuláře, cizí měna z Doručených a zpětné platby kurzem ČNB dne, rozdělenou platbu jde upravit – **(v12.39–v12.41)**, FIX-508 až FIX-516.

### ✅ TODO-384 · UZAVŘENO S31 (Milan 17. 12.) · Přesun do investic a zůstatek peněženky · P1 · Milan (8. 11.)
- **Cesta:** Transakce → + → Přesun → 📈 Do investic & spoření.
- Milan 8. 11. ve 21:02: „peníze mi nezmizí, ale z mého účtu (peněženky) ano, tím pádem se bude rozcházet zůstatek ke dni“. Ve 21:44: „když dám Přesun → Investice, neodečte se mi částka z peněženky“ (screen: Penzijko 2× 200 Kč 8. 11.).
- Zjištěno: přesun se ukládá jako jedna transakce v přesunové kategorii s `wallet` = „Z peněženky“ (`txAssetFrom`); zůstatek peněženky ho odečte (průběžný zůstatek na screenu klesá −6 466,60 → −6 666,60 → −6 866,60), do výdajů měsíce se nepočítá (záměr – peníze zůstávají tvoje). Když pole „Z peněženky“ zůstane prázdné, neodečte se nikde.
- **Příště:** na jeho datech zjistit, kde vidí neodečtenou částku (Peněženky? Dashboard?), jestli peníze reálně odcházejí z bankovního účtu a jestli investice mají být vlastní peněženka. Neopravovat bez rozhovoru.

### ✅ TODO-385 · HOTOVO v12.43 · Cashback – „Propojit s transakcí“ až po uložení · P2 · Milan (8. 11.)
- Tlačítko se objeví až po uložení transakce, má být k dispozici už při zápisu.

### ✅ TODO-386 · HOTOVO v12.43 · „Opakovaná platba“ u běžné transakce · P2 · Milan (8. 11.)
- Dnes jen u Dluh / Splátka.

### TODO-387 · Peněženka se zůstatkem „ke dni“ – starší platby se tiše neodečítají · P2 · nabídnuto (8. 11.), čeká na Milana
- Eurová peněženka: zůstatek 0 € ke dni po 3. 10. → platba 3. 10. (Google Play −22,33 €) je „už v zůstatku“. Návrh: upozornění při uložení peněženky („N starších transakcí se nepromítne“) + šedý průběžný zůstatek „už v zůstatku ke dni“.

### TODO-388 · Editor účtenky – co se do v12.42 nevešlo · P3
- ⭐ Sledované téma pro celou účtenku najednou (dnes ⭐ u každé položky zvlášť).
- Název „Druh“ i jinde, kde se mluví o zeleném tagu (Mapa položek, nápověda, Statistika položek).
- Modré tagy položek v exportu CSV a v reportu.

### TODO-389 · Tracker – propojení s financemi · P4 · Milan (13. 11.) – „možná někdy v budoucnu“
- **Cesta:** Měřidla → 📍 Tracker (v12.48 zatím bez propojení – Milan: „teď to uděláme jednoduše“).
- **Návrh (S29):** k trackeru připojit zdroj – kategorii, obchodníka, štítek nebo položku z účtenky přes skupinu z Mapy položek (pivo z obchodu je položka účtenky, ne transakce).
  1. **Statistiky s penězi:** útrata za měsíc, cena za jeden výskyt, roční přepočet („pivo ≈ 25 000 Kč/rok“), v měsíčním grafu druhá řada v Kč.
  2. **Automatické výstupky:** platba u holiče nebo účtenka s pivem zapíše výstupek sama; odlišit obrysem od ručního; ruční klepnutí a platba ve stejný den se sloučí (nic dvakrát).
  3. **Opačný směr:** klepnutí na „Dnes“ nabídne „Zapsat i výdaj 250 Kč?“ s poslední cenou → jedním klepnutím tracker i transakce.
  4. Bonus: z průměrného odstupu odhad příští návštěvy (holič) do Budoucích plateb; připomínka „dlouho nebylo“ (byla v návrhu na plátně „Tracker – návrh“).
- Data připravená: `users/{uid}/tracker/{id}` má prostor pro pole `zdroj`; výstupky z financí by se neukládaly, počítaly by se při zobrazení.

### Audit S29 (TODO-377) – stav po v12.49 · 13. 11.
- ✅ v12.49: I1 podezřelá cena, I3 → karta 📅 Tvoje inflace po měsících (řetězový index), I4 → přepínač akčních cen pro celou stránku, I5 poznámka „od první ceny“ + přejmenování na „Pohyb cen“, I6 shrinkflace, I7 Finanční obraz, A1, A3, A4, A5, A6, K1, K2, K3.
- ❌ Zrušeno (Milan): I2 změna obchodu (položka je nezávislá na obchodě – funguje správně), A2 běžící měsíc v AI rádci („aspoň to vidíš online“).
- ⏸ **TODO-390 · Vozidla – Čistý náklad Kč/km** (V1): dělí všechna tankování, ale km jen od prvního zápisu tachometru (Milan: 4,35 Kč/km vs. čistý náklad 5,19 Kč/km; při stejném základu ~3,46). Milan: „probereme zvlášť“. + V3 (LPG + benzín, nepřiřazená tankování).
- ⏸ V2 celkové náklady auta na km – Milan zatím nechce.
- Zpráva: Projekt → `claude/AUDIT-vypocty-S29.md`.

### v12.50 (14. 11.) – drobné opravy z Milanova průchodu
- ✅ Duplikáty (podobný název jen do 5 dní, šablony), Radar → Do výplaty (stav, graf den po dni, týdny), Příští měsíc (režim Od výplaty viditelně), Tagy (zelený druh × modrý tag), čísla v dlaždicích (Aktiva, Komunita), simulace směny s odpolední, Tracker (tlačítko do detailu), menu odznaky, Report graf 2.1.
- ⏸ TODO-390 Vozidla – Čistý náklad Kč/km: Milan se ptal, proč 4,35 vs. 5,19 → vysvětleno (příspěvek v Ceně za km není; čistý náklad dělí všech 5 tankování km od prvního tachometru). Čeká na rozhodnutí, jak počítat.

### v12.51 (14. 11.) – Predikce × skutečnost po kategoriích
- ✅ Deník (list pod dvoustranou) + Měsíční report Premium (nová strana) – jeden zdroj `denikPredikceTabulka`; snímek ukládá `predKat`; skutečnost živě. Admin: Verze na konci.
- ❓ K rozhodnutí: Deník je stále jen pro admina (ostatní uvidí tabulku jen v Reportu). Podkategorie v tabulce zatím nejsou (jen kategorie).
- 💡 Nápady po průchodu (Milan se ptal, 14. 11.): jeden odhad příjmu a jedny „moje výdaje“ pro celou appku; sloučit Radar + Příští měsíc + Predikci; sloučit Report a Měsíční report; karty bez dat neukazovat nuly a varování; mapa karet (co kde počítá). Chyby k ověření: víceslovné druhy se v Tagech rozpadají (#Hotová #jídla), Radar Měsíc „Příjmy 0 / Riziko“ vs. „Můžeš utratit 28 193“, Do výplaty bez příjmu ukazuje −3 216, Komunita 2 673 vs. 1 478 Kč, Report „+40 084 %“.

### v12.55–v12.57 (17. 11.) – Deník jako kniha
- ✅ v12.55: listy (Měsíc · Čísla · Úkolníček · Dlužníček · Vyhodnocení · Kronika), listování, 📑 Obsah roku, 🔖 záložka, 🔍 hledání, 🎨 vzhled (6 papírů, 6 písem, 7 barev), 🎤 diktování. Data `users/{uid}/data/kniha` (osobní), vzhled `uiCfg.kniha`.
- ✅ v12.56: listy Vybarvování (dny bez útraty, týdny, razítka, teploměr, výzva 52 týdnů) a Obálky (+ vlepené účtenky), tisk A5 / šablona / celý rok, 🔒 zámek (PIN aplikace nebo vlastní), termín u úkolu, světlý papír i pro původní karty.
- ✅ v12.57: list Týden, teploměr podle peněženky / aktiva, Roční ohlédnutí v obsahu.
- ⏸ **TODO-391 · Deník – sdílená stránka s partnerem (tlačítko „Propojit“)** – Milan 17. 11.: „zatím nedělej, ulož do todo“. Představa: společný úkolníček (případně i dlužníček), ostatní zápisky zůstávají soukromé. Propojení jen po výslovném klepnutí na „Propojit“ u obou. Potřebuje nový společný uzel v databázi, do kterého zapisují oba → **nová pravidla Firebase + testy pravidel**, proto samostatná verze.
- ❌ Zrušeno (Milan 17. 11.): večerní připomínka „zapiš dnešní řádek“; propojení úkolu s termínem do Budoucích plateb.
- ⏸ Zatím ne (Milan 17. 11.): fotka do zápisku ke dni.
- Drobnosti k dořešení: vlepená účtenka otevírá stránku Účtenky, ne přímo danou účtenku; na Nočním papíru zůstávají původní karty pergamenové.

### v12.58 (17. 11.) – Chytré pohledy (Milan: „něco, co ostatní aplikace nemají“)
- ✅ 🏷️ Skutečné slevy a 📈 Co kdyby zdražilo (Inflace), 🍽️ Cena talíře (DNA nákupu → Živiny), ⏱️ Skutečná hodinová mzda (Kalkulačky). Soubor `js/chytre.js`.
- ⏸ **TODO-392 · Cena v hodinách práce v Reportu** – Milan: „šla by udělat v Reportu jako text pro celé kategorie jako zajímavost“ (např. „Doprava tě tento měsíc stála 14 hodin práce“). Hodinovka z `kalkHodinovka`.
- ⏸ **TODO-393 · Můj košík podle obchodů** – Milan: „to by mohlo být zajímavé“. Obvyklý košík z účtenek naceněný v každém obchodě, kam chodíš; s komunitními účtenkami i upozornění, kde je položka levnější. Stejný základ (historie cen položky po obchodech) by posloužil i pro „Dobrou cenu u regálu“ (sken čárového kódu v obchodě).
- 💡 Nápady bez rozhodnutí: zápis jednou větou, záruky a doklady z účtenek, spíž, zmenšená balení (karta v Inflaci).
- ⏸ **TODO-394 · Dobrá cena u regálu** – Milan 19. 11.: „možná by to bylo taky dobré, zapíšeme do TODO“. U regálu naskenuješ čárový kód (nebo napíšeš výrobek) a appka řekne, jestli je cena dobrá: proti tvým dřívějším nákupům a cenám z komunitních účtenek (nejnižší / obvyklá cena, kde to bývá levněji).
- ✅ v12.63: Admin → 🥕 NutriDatabáze – pád u řádku bez páru opraven.

### v12.63 (20. 11.) – Milanův průchod 19. 11. večer
- ✅ NutriDatabáze: upřesnění podle názvu z účtenky (worker `/nutri-upresni`, jen kódy), vysvětlení trh / modelová receptura v adminu.
- ✅ Skener: číslice pod čarami přes Tesseract v telefonu (CDN jsdelivr/unpkg, ~7 MB při první potřebě), jen s platnou kontrolní číslicí.
- ✅ Radar → Měsíc: jeden příjem (`radarPrijemMesice`) pro kartu, „volně utratit“, projekci i graf; odhad do 6 dní po očekávané výplatě, pak ⚠️; druhá čára „vč. ostatních“; graf v rozlišení displeje.
- ✅ Radar → Do výplaty: karty 3 + 2, cyklus podle ⭐ hlavního zdroje, zpožděná výplata prodlouží starý cyklus (až 6 dní).
- ✅ Komunita → Já vs. ČSÚ: seznam „kde COICOP chybí“ s výběrem oddílu; „mimo spotřebu“ (`c.coicopMimo`) se už nepočítá do chybějících.
- ✅ Tagy: čárka jde napsat, tlačítko „＋ další tag“.
- ⏸ Zůstávají otevřené body auditu: S28 bod 15 (míry spoření, TODO-378), bod 24 (repo, TODO-379), S29 V1/V3 (TODO-390), Stripe × body za doporučení, bonus za partnera.
- 💡 Nabídnuto, nerozhodnuto: u konkrétního výrobku vlastní pár NutriDatabáze (jen pro ten výrobek).

### v12.64 (20. 11.) – Deník jako kniha, 1. část nového konceptu (canvas „Deník – koncept přepracované knihy“)
- ✅ Desky + PIN při vstupu, otevření otočením desek, vnitřní strana s obsahem, barevné záložky po straně, listování za prstem, posun při přiblížení, křížek ve Vzhledu.
- ~~⏸ 2. část (čeká na Milanův souhlas s návrhem 8–10 na plátně): Týden jako hlavní místo pro Den po dni (z Měsíce pryč, místo něj klik na den), Poznámky (2 stránky + lístečky místo Volné stránky), Mise a razítka na stránkách + Sbírka razítek + vlastní mise, Kronika po kapitolách.~~
  **(Session 29 update):** ✅ hotovo ve v12.67–v12.69 – dvoustrana na PC, kalendář v Měsíci, list Útraty a zápisky, Vyhodnocení se Stálo to za to, Kronika po kapitolách I–IV. Poznámky, mise, razítka a Sbírka → TODO-395; Osa života (nový vzhled) → TODO-396.

### Bezpečnostní kontrola S29 (17. 11.) – zpráva v Projektu `claude/BEZPECNOST-S29.md`
- ⏳ Čeká na Milanovo rozhodnutí, nic se neměnilo. Nálezy: 🔴 B1 uložené XSS v Nákupním seznamu (obchod u sdílené ceny), 🔴 B2 limit AI obejitelný typem `bank_statement` (999 volání), 🔴 B3 kontaktní formulář bez limitu a bez ošetření HTML, 🟠 B4 souběžná volání počítadlo nezapočítá, 🟠 B5 chat bez stropu na délku, 🟠 B6 trial donekonečna (nové e-maily, účty bez e-mailu), 🟠 B7 profil / reviews / referrals čitelné pro každého přihlášeného, 🟡 B8 domácnost s otevřeným vstupem, 🟡 B9 zápisy bez omezení, 🟡 B10 doporučení jdou nafouknout.
- Ověřit ve Firebase konzoli: je vypnuté anonymní přihlášení? je zapnutý App Check?
- ✅ v12.60 (17. 11.): opraveno B1–B5, částečně B6 (účet bez e-mailu = limity Free pro AI) a B7 (profil jen pro majitele, admina, partnera, člena domácnosti). Nasazení pravidla → worker → GitHub. Zbývá B8–B10 a rozhodnutí k opakovaným účtům (trial jen s ověřeným e-mailem, App Check, vypnout anonymní přihlášení po schválení v Google Play).
- ✅ v12.61 (17. 11.): B6 trial jen s ověřeným e-mailem i v pravidlech · B7 seznam kódů doporučení jen admin · B8 kód domácnosti jen majitel · B9 omezené zápisy (podpora, affiliate, kliky, katalog) · B10 body za doporučení počítá a Premium zapisuje worker (`/redeem-points`), konverze jen pozvaný, 50 b., ověřený e-mail, potvrzení po 14 dnech. Admin už žádosti o body ručně neaktivuje.
- ⚠️ Známé omezení B10: kdo má aktivní předplatné přes Stripe a uplatní body, prodlouží si `premiumUntil`; další platba přes Stripe může konec přepsat na konec svého období (body by propadly). Řešit, až se to stane.
- ℹ️ Bonus za přidaného partnera (share.js, PARTNER_BONUS_PTS) zapisuje do cizího `users/{uid}/referral/earned` – pravidla to nikdy nepouštěla, bonus tedy nikdy nefungoval. Rozhodnout, jestli ho zrušit, nebo udělat přes worker.

---

## Dodatek Session 29 · v12.62–v12.69 (2026-11-19 až 2026-11-23) **(Session 29)**
Shrnutí: `doc/Summary_s29.md` · plán další session: `doc/PLAN-SESSION-30.md`.

### v12.62 (19. 11.)
- ✅ Admin → Item Tagy: automatické potvrzení zelených štítků (práh, filtr 🤖).
- ✅ Kalendář → Pracovní: příplatek 🌇 Odpolední, simulace ranní → odpolední → noční → zrušit.
- ✅ Transakce → ⚠️ Podezřelé: druhá transakce páru; Měsíční report → Stálo to za to: skupiny po položkách, povinné platby se nehodnotí.

### v12.65–v12.66 (22. 11.)
- ✅ Sleva u položky bez řádkové částky (`lineAmt` = cena × počet − sleva) – všude, i u uložených účtenek.
- ✅ Duplikáty: maže se vždy přebytečná kopie; hlášky 🗑 SMAŽE SE / ✅ ZŮSTANE; swipe → ✎ Upravit u všech upravitelných transakcí.
- ✅ `firebase.json`: `microphone=(self)` (diktování v Deníku).

### v12.67 (22. 11.)
- ✅ Transakce → 🔍 Filtr: „❔ ?“ (bez kategorie, smazaná kategorie), podkategorie bez výběru kategorie.
- ✅ Finanční radar → Do výplaty: 5 stejných karet; Měsíc → Den po dni: graf 375 px.
- ✅ Deník: větší desky na PC.
- ✅ Kalendář → Výplatnice → Historie: kompaktní detail (tabulka nahoře, „kód text …… částka“), kompaktní formulář.

### v12.68 (23. 11.) – Deník 2. část
- ✅ Dvoustrana na PC se stejnou výškou stránek, listování po dvou.
- ✅ Měsíc: kalendář místo Den po dni (klik na den → Týden).
- ✅ Nový list Útraty a zápisky; Vyhodnocení se Stálo to za to a Co se opakuje; Kronika po kapitolách I–IV.

### v12.69 (23. 11.)
- ✅ Statistika položek: Nákupů × Ks (dřív „Ks“ = počet řádků) + KPI Kusů.
- ✅ Cena talíře: Kč/kg, odkud je energie, cukry/tuky/sůl/vláknina na 1 000 kcal, Odkud to v košíku je, Srovnání potravin; bílkoviny jen u zdrojů bílkovin, bez zdvojených názvů.
- ✅ Grafy → Obchody a graf 12 měsíců u druhu zboží: na PC poloviční výška.
- ✅ Deník → Útraty a zápisky na papíře knihy.
- ✅ Kalkulačky: rozklikávací dlaždice; Co kdyby zdražilo s posuvníkem 1–30 % a grafem; Skutečná hodinová mzda s grafem.

### Nové a zbývající
- ⏸ **TODO-395 · Deník 3. část** – Poznámky (2 stránky + lístečky), mise a razítka na stránkách (⭐ úkol, SPLACENO), Sbírka razítek, vlastní mise s odměnou; vlepená účtenka → konkrétní účtenka; Noční papír u původních karet.
- ❓ **TODO-396 · Osa života – nový vzhled z konceptu** (vodorovná osa, etapy, plány čárkovaně, čára „dnes“) – čeká na Milana.
- 💡 **TODO-397 · Statistika položek → jednotlivé nákupy po kliknutí na řádek** (návrh).
- 💡 **TODO-398 · Výška SVG grafů na PC v celé appce** (Měsíční report, Vozidla, Témata…) (návrh).
- 💡 **TODO-399 · NutriDatabáze – vlastní pár pro konkrétní výrobek** (nabídnuto v12.63).
- ⏸ Dál otevřené: TODO-378, 379, 390, Stripe × body, bonus za partnera, 391–394.

---

# Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav) **(Session 30)**

Shrnutí: `doc/Summary_s30.md` · Výživa: `doc/PLAN-VYZIVA.md`.

### ✅ Dokončeno v Session 30
- [x] v12.70–v12.71 Editor účtenky: datum povinné, typ platby (i hromadně u starších), zaokrouhlení, mezisoučty, našeptávač u ruční účtenky; sójové výrobky → Luštěniny – **(Session 30)**
- [x] v12.72 Propojení hledá v poznámkách a tazích; splatnost opakované platby; podkategorie v Doručených; Simulace života v Kalkulačkách; Moje spojení kódů – **(Session 30)**
- [x] v12.73 Platba šablony z notifikace (±7 dní) a v Podezřelých; `doc/` a `docs/` mimo hosting – **(Session 30)**
- [x] v12.74 Import z Excelu: .xlsx, Peněženka, Typ platby, česká čísla (FIX-551) – **(Session 30)**
- [x] v12.75 Megagraf: řazení celých sloupců, doplňkový graf (FIX-539) – **(Session 30)**
- [x] v12.76 Predikce: pevné / pravidelné / občasné, kategorie = součet podkategorií, rychlost (FIX-540, ADR-297) – **(Session 30)**
- [x] v12.77–v12.79 Sjednocení obchodů, EAN a druhy u sloučených obchodů, rychlý našeptávač (FIX-541, FIX-542, ADR-295) – **(Session 30)**
- [x] v12.80 Druh zelený, paměť jen kategorie, Mysli ≠ myš, záruka do data, obchodník z notifikace, srovnání potravin, Kalkulačky v okně (FIX-543–545, ADR-296) – **(Session 30)**
- [x] v12.81 + v12.84–v12.87 🥗 Výživa fáze 1–4 a vejce / káva / čaj (ADR-298–300) – **(Session 30)**
- [x] v12.82 Report bar podle čerpání, témata u rozdělení, Použít na všechny + 🧠, Kam se zapíše, osiřelé aktivum (FIX-546–548, ADR-302, ADR-303) – **(Session 30)**
- [x] v12.83 Souhrn výdajů: pevný první sloupec, rozdíl v Kč (FIX-549) – **(Session 30)**
- [x] **TODO-396** Osa života – ~~nový vzhled z konceptu~~ ✅ uzavřeno: Milan „nechat současný“ – **(Session 30)**

### Aktualizace existujících
- **TODO-362 (Session 30 update):** v12.72 tlačítko „Stáhnout FinanceFlow Inbox“, v12.80 obchodník z notifikace se ukládá. Revolut 20 € (revtag) se nezachytil → TODO-404.
- **TODO-388 (Session 30 update):** ⭐ téma u části ručně rozdělené platby hotovo (v12.82); téma pro celou účtenku najednou dál otevřené.
- **TODO-395 (Session 30 update):** Finanční deník bude samostatná appka (nový projekt); Deník 3. část ve FinanceFlow zůstává otevřená.
- TODO-397, TODO-398, TODO-399 beze změny (návrhy).

### Nové úkoly
### TODO-400 · Výživa fáze 5 – éčka a problematické složky **(Session 30)** · P2 · čeká na Milana
- **Soubor:** `data/` (nová tabulka, vlastní `?v=`), `ean-sken.js`, `receipts.js`
- **Akce:** tabulka éček (kód, název, závažnost 0/1/2, poznámka, zdroj) + seznam problematických složek; napojit na `p.aditiva` a `p.slozky` (worker v12.86).
- **🔗 Cross-reference:** `doc/PLAN-VYZIVA.md` fáze 5

### TODO-401 · Výživa fáze 6 – souhrn složení ve Výživě, body závažnosti, fotka složení **(Session 30)** · P3
- **🔗 Cross-reference:** `doc/PLAN-VYZIVA.md` fáze 6, TODO-400

### TODO-402 · Landing page – rámeček telefonu a zvětšené výřezy **(Session 30)** · P2 · čeká na screenshoty z mobilu
- Plátno Design (landing demo), blok „Finanční slepota 20 000–35 000 Kč“ a procenta zůstávají.

### TODO-403 · Převodník měn u částky = měny peněženek, bez SKK **(Session 30)** · P3 · nabídnuto
- Dnes 8 měn vč. zrušené SKK, chybí NOK, SEK, DKK, JPY, CAD, AUD, UAH (peněženky jich umí 14).

### TODO-404 · Inbox – upozornění „z telefonu X dní nic nepřišlo“ **(Session 30)** · P2 · čeká na Milana
- Revolut příjem 20 € (revtag) se nezachytil; parser text zvládá. Čeká na screenshot karty „4. Poslední zachycené platby“ v Inboxu.
- **🔗 Cross-reference:** TODO-362

### TODO-405 · Reset hesla z vlastní domény **(Session 30)** · P3 · Milan
- Zpráva z výchozího odesílatele Firebase chodí se zpožděním / do spamu → vlastní doména v šablonách Firebase (DNS).

### TODO-406 · Kalkulačka neočekávaného výdaje **(Session 30)** · P4 · nabídnuto
### TODO-407 · Obnova ze zálohy – výběr, co obnovit (ztracená účtenka) **(Session 30)** · P3 · nabídnuto
- Kaufland 1 490,99 Kč (12. 9.) – kódy se neuložily; zálohy drží jen 5 dní.

### TODO-408 · Nasadit worker v12.86 **(Session 30)** · P1 · Milan
- v12.85 `nutrice.kj`, v12.86 `palma`, `slozky`, kv 3 (starší karty se obnoví při otevření, v12.87).

**(Session 30 update, v12.88):** ✅ Testy: `tools/spust_testy.sh` (plochá složka), všech 263 sad prochází; opraven radar Do výplaty na mobilu (FIX-553).


---

# Session 30 · dokončení (2026-12-01 až 2026-12-04) · v12.89 → v12.95 **(Session 30)**

Shrnutí: `doc/Summary_s30.md` → „Dodatek v12.89 → v12.95“ · plán další session `doc/PLAN-SESSION-31.md`.

### ✅ Dokončeno
- [x] v12.89 Dashboard pamatuje skrytí dluhů a aktiv; 🧮 Nečekaný výdaj (**TODO-406** ✅) – **(Session 30)**
- [x] v12.90 Zdražování a Inflace z běžné ceny, 🏷️ Akce z regálu, Radar → 🛍️ Drobné nákupy, převodník bez SKK (**TODO-403** ✅, FIX-554) – **(Session 30)**
- [x] v12.91 Angličtina – kostra (`i18n.js`), bez slovenštiny, úvodní nastavení Hotovo / Nechat na později, ☁️ Obnovit ze souboru, `tools/demo_data.js` (ADR-305) – **(Session 30)**
- [x] v12.92 📉 Nižší sazba místo `lepsi-uver.html`, `leads` zavřené, APK Inboxu skrytý v Play appce (ADR-304) – **(Session 30)**
- [x] `legal.html` provozovatel a zpracovatelé, `smazani-uctu.html#smazani-dat`, `tools/play_grafika.py` (**TODO-364** ✅ až na potvrzení odstavce Premium → TODO-413) – **(Session 30)**
- [x] v12.93 Podezřelé – podobná částka a semafor; Výživa z názvu; pecen → chléb (FIX-555, FIX-556, ADR-308) – **(Session 30)**
- [x] v12.94 Do výplaty – odloženo a schodek, stav s projekcí, uzavřený cyklus; Podezřelé – podkategorie; 🔁 u přesunu; Druh v kartě výrobku (FIX-557–560, ADR-307, ADR-312) – **(Session 30)**
- [x] v12.95 Peněženky a karty – 🎁 benefitní karta, ➕ zaplaceno více způsoby, 💳 kreditka, 👶 spoření pro děti (ADR-309–311) – **(Session 30)**

### Aktualizace existujících
- **TODO-363 (Session 30 update):** Play Console – deklarace hotové (Zabezpečení údajů, Finanční funkce „Jiné“, Inzertní ID Ne, 18+), listing a grafika hotové, uzavřený test založený; zbývá TODO-413.
- **TODO-384 (Session 30 update):** přesun do investic a spoření ubírá Volné v Do výplaty („odloženo“, v12.94); zůstatek peněženky ho odečítal už dřív.
- **TODO-386 (Session 30 update):** 🔁 Opakovaná platba i u Přesunu (v12.94). Milan: každá opakovaná platba = šablona, funguje správně.
- **TODO-407 (Session 30 update):** obnova ze staženého souboru hotová (v12.91); výběr, CO obnovit (jedna účtenka), dál otevřený.
- **TODO-408:** dál čeká – nasadit worker v12.86. Navíc nasadit **pravidla v12.92**.

### Nové úkoly
### TODO-409 · Sleva na celý nákup jako řádek účtenky (varianta A) + 1+1 **(Session 30)** · P1 · Milan schválil
- **Soubor:** `receipts.js` (editor, `lineAmt`, `rcptRozdelTx`), `chytre.js`, `inflace.js`, `vyziva.js`, worker (AI analyzér vrací slevu dokladu zvlášť)
- **Akce:** řádek 🎟️ „Sleva na nákup“ (kupón, body, „nad 1 500 Kč“, % z nákupu) – mimo sledování cen, Inflaci, rozpětí a Výživu; v Slevách jako „Kupóny a slevy na nákup“; do kategorií poměrem. Výchozí není „na nejdražší položku“; přiřazení k položce jen u silného kandidáta. 1+1 na dvou řádcích → 50 % na oba.
- **Milan:** vratné lahve beze změny; rozpis „hodnota / kupón / zaplaceno“ ve Statistice položek asi není potřeba (stačí poznámka „ceny z účtenky, bez slev na celý nákup“).

### TODO-410 · Musím / Potřebuji / Chci **(Session 30)** · P3 · návrh, Milan promýšlí
- Dnešní „charakter výdaje“ (`expenseChar`) = pravidelnost, ne nutnost. Návrh: výchozí podle kategorie, výjimka u podkategorie; podíly v Měsíčním reportu a Radaru, kolik jde reálně ušetřit (hlavně „chci“).
- **🔗 Cross-reference:** TODO-414

### TODO-411 · 🔍 Sesouhlasit s bankou **(Session 30)** · P2 · nabídnuto, bez odpovědi
- U peněženky: zadáš skutečný zůstatek → rozdíl + kandidáti (duplicity, výběr z bankomatu jako výdaj, platba z jiné peněženky, přesun bez protistrany, chybějící přesun z kreditky).

### TODO-412 · Plánovaný výdaj – vím, že koupím, nevím kdy a za kolik **(Session 30)** · P3 · Milan promýšlí
- Pozor na záměnu: Radar → Měsíc → „Plánovaný výdej“ = utraceno + denní tempo × zbývající dny (jiná věc). Možná vazba na Přání a cíle.

### TODO-413 · Google Play – uzavřený test a produkce **(Session 30)** · P1 · Milan
- 12+ testerů na 14 dní (seznam „Test financeflow“), screenshoty z telefonu (nabídnuto zarámování 1080×1920 s popisky), potvrdit odstavec Premium (vrácení peněz) v `legal.html`, nový balík (minSdk 24, versionCode 2).
- **🔗 Cross-reference:** TODO-363, `doc/google-play.md`, `doc/google-play-listing.md`

### TODO-414 · Výchozí charakter výdaje u kategorií **(Session 30)** · P3 · návrh
- Radar → Do výplaty → „Od výplaty k výplatě“ ukazuje u Milana skoro vše „Neurčeno“ – kategorie nemají `expenseChar`. Návrh: předvyplnit u výchozích kategorií (Bydlení, splátky = fixní…), uživatel změní v ✎ Upravit kategorii.

### TODO-415 · NutriDatabáze – potvrdit návrhy a granátové jablko **(Session 30)** · P2 · Milan
- Admin → 🥕 NutriDatabáze: potvrdit návrhy (paprika, chléb…), ručně namapovat granátové jablko.

### TODO-416 · Kreditka – propojit s 💥 Nečekaným výdajem a Půjčkami **(Session 30)** · P4 · nápad
- Kalkulačka Nečekaný výdaj by mohla vzít limit, poplatek a lhůtu ze skutečné kreditky; vyčerpaná částka jako krátkodobý dluh v Půjčkách / Čistém majetku.

---

## Session 30 · pokračování (2026-12-05 až 2026-12-09) · v12.96 → v13.06 **(Session 30)**

**Hotovo:** TODO-409 sleva na celý nákup + 1+1 (v12.98) ✅ · TODO-408 worker nasazen (Milan, worker v13.02, 2026-12-09) ✅ · audit A1, A2, A3, A6, A10, A11, A16, A17 ✅ · A14 rozhodnuto (Úspory (Bank) zůstává) ✅ · logo + Google Play grafika a snímky nahrány ✅.

### ✅ TODO-417 · HOTOVO v13.13 · ⛽ Tankování – počátek vozidla a Čistý náklad Kč/km **(Session 30)** · P1 · hlavní bod
- Vozidlo: **datum koupě + stav tachometru** (Milan 63 030 km) jako počátek; „Najeto“ od koupě.
- První tankování v seznamu = počátek (cena a litry známe, km ne), km a spotřebu dává až další (plná–plná, Milanův Excel).
- Sjednotit základ „Čistý náklad Kč/km“ s „Cena za km“ (dnes dělí všechna tankování km od prvního tachometru, TODO-390).
- **Otázka:** počáteční tankování do Ceny za km, nebo jen do Zaplaceno celkem? (návrh: jen Zaplaceno celkem)

### ✅ TODO-418 · HOTOVO v13.14 (+ A23 SRI) · A5 – text s HTML v datech se vykoná **(Session 30)** · P1
- `escHtml` v řádcích transakcí, kategoriích, peněženkách, dluzích, obchodech, Budoucích platbách (`item.name`), jméno a fotka partnera v menu; běhový test s vloženým `<img onerror>` přes všech 47 stránek. Potom A23 (SRI u skriptů z CDN).

### ✅ TODO-419 · HOTOVO v13.15 · 🏷️ Pojmenování čísel účtů (protiúčet) **(Session 30)** · P1
- „Pojmenovat účet“ v transakci → `S.uiCfg` (číslo → jméno), zobrazit místo čísla, použít i při importech.

### ✅ TODO-420 · HOTOVO v13.16 · A4 – index transakcí (výkon) **(Session 30)** · P2 · Milan souhlasí
- `getActual`: šuplíky podle měsíce × kategorie, přestavět po každé změně dat; test, že čísla sedí na korunu; měřit Predikci a první načtení.

### TODO-421 · A9 – nový uživatel + „cesta nováčka“ **(Session 30)** · P2 · Milan souhlasí
- Prvních 3 měsíců skutečně přijatý příjem místo ⅓ a ⅔; štítek „🌱 Sbírám data – měsíc X ze 3“ na Skóre, Finančním zdraví, Reportu.
- Promyslet stránku „cesta nováčka“ v menu (průběh sběru a vyhodnocení dat), proklik z Dashboardu.

### ✅ TODO-422 · HOTOVO v13.15 (js/spolecne.js, admin.js líně) · A13 – rozdělit administrační modul **(Session 30)** · P2
- Běžné funkce (rozdělení platby, tagy, filtry) z admin.js do vlastního modulu, admin načítat jen adminovi.

### ✅ TODO-423 · HOTOVO v13.23 · A15 tiché chyby, A19 hosting, A21 mrtvý kód, A22 dokumentace **(Session 30)** · P3
- A19: `firebase.json` `ignore` doplnit (`ai_memory/`, `Playwrite/`, `skills/`, `.agents`, `js/smoke.js`, `report-nahled-v3.html`), nebo složky z repa vyklidit.
- A15: důležité `catch` zapisovat do Sentry. A21: ~41 funkcí bez volání – prověřit (admin) a smazat. A22: krátký soubor „Otevřené úkoly“, uzavřít staré sekce todo/bugs.

### TODO-424 · Firebase App Check **(Session 30)** · P3
- Registrace webové appky (reCAPTCHA v3) + kód v appce, teprve pak vynutit. ⚠️ Oprava (S31): anonymní přihlášení **používá FinanceFlow Inbox – nevypínat**. Vynucení App Check pro databázi by Inbox odstřihlo.

### ✅ TODO-425 · HOTOVO v13.16 · 💡 Rychlá kontrola zdarma (bez AI) **(Session 30)** · P2
- Tip z pravidel: největší nárůst kategorie proti průměru, překročený limit, blízká splatnost; AI jen na tlačítko.

### TODO-426 · Karta „Kolik jsem ušetřil“ **(Session 30)** · P3
- Doložené slevy + proti průměru.

### TODO-427 · Graf příjmy × výdaje **(Session 30)** · P4 · odloženo (Milanův návrh)
- Dva grafy nad sebou na jedné ose dní, výdaje schodovitě nahoru, schodek červeně do grafu příjmů.

### TODO-428 · 💳 Kreditka – ověřit model na výpisu **(Session 30)** · P2 · Milan pošle fotku výpisu

### TODO-429 · 🍽️ Cena talíře na osobu a den **(Session 31, z otázky 8 v PLAN-SESSION-30)** · P3
- **Cesta:** Analýza účtenek → DNA nákupu → Živiny → 🍽️ Cena talíře (dnes jen za měsíc).
- Přepočet na osobu a den (Kč, kcal, bílkoviny) podle složení domácnosti z Nastavení (OECD / počet osob).

### TODO-430 · 📈 Vývoj ceny 1 000 kcal po měsících **(Session 31, z PLAN-SESSION-30)** · P3
- Vlastní „inflace jídla“: graf Kč za 1 000 kcal po měsících (z účtenek s nutričními daty). Kam: Cena talíře nebo Inflace – rozhodne Milan.

### Nedělat (Milan): A8 časová pásma, A12 angličtina (zatím), A18 přístupnost, zařazení výrobku podle kategorie OFF, levnější model pro chat.
