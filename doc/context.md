# FinanceFlow – Context pro AI asistenta (Session 1+3+7)

> Tento dokument je aktualizací hlavního `context.md` v Projectu. Datum vytvoření: 2026-05-14
> Merge dokumentů ´context.md session 1+2+3´ a context_combinate z combinated patche 7 + 7.1
> **Doplnění Session 25** (2026-10-09): na konci souboru nová sekce „Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61“ včetně dodatku v11.28–v11.30. Přehled v `doc/Summary_s25.md`.
> **Doplnění Session 29** (2026-11-23): na konci souboru nová sekce „Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69“. Přehled v `doc/Summary_s29.md`, plán `doc/PLAN-SESSION-30.md`.
> **Doplnění Session 30 (průběžně)** (2026-11-28): na konci souboru sekce „Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav)“. Přehled v `doc/Summary_s30.md`.
Dokument je ze zálohy doc_s4, kde Claude konsolidoval všechny sessions, k tomu bylo přidáno Merge z session 1-3 a -> doplněny informace v souboru CONTEXT_CONSOLIDATED_2026-05-14.md (Claude)
Tento CONTEXT_CONSOLIDATED_2026-05-14.md byl mergeován s PATCH-session7-COMBINED (s7+7.1) (Claude)

## Název projektu
**FinanceFlow** – Rodinné finance pod kontrolou

## Cíl aplikace
Webová progresivní aplikace (PWA) pro sledování osobních a rodinných financí.
Umožňuje správu příjmů/výdajů, import z banky, AI analýzu účtenek, grafy,
predikce, správu půjček, rozpočtů a srovnání výdajů s průměry ČSÚ.
Cílí na český trh, plánuje se vydání na Google Play.

**(Session 3 update):** Rozšířeno o import bankovních transakcí přes Android notifikace,
AI finanční poradce. Cílovka: česká domácnost, primárně mobilní web.

## Použité technologie

### Aktuální stack (Session 3)
| Vrstva | Technologie |
|--------|------------|
| Frontend | HTML5, CSS3, Vanilla JavaScript (bez frameworku) |
| Databáze | Google Firebase Realtime Database (europe-west1) |
| Auth | Firebase Authentication (Google Sign-In / Google OAuth) |
| AI proxy | Cloudflare Worker (Node.js runtime) |
| AI model | Claude Sonnet (`claude-sonnet-4-20250514`) přes Anthropic API |
| Email | **(Session 3)** Resend.com API (přes Worker) – viz omezení níže |
| Hosting | **(Session 1)** GitHub Pages &nbsp;·&nbsp; **(Session 2 + 3)** Firebase Hosting (primary) &nbsp;·&nbsp; **(Session 6)** + GitHub Pages secondary (větev `dev`) |
| Offline | Lokální režim přes `localStorage` (bez Google účtu) |
| Verzování | GitHub (větve: `main` = produkce, `dev` = vývoj) |
| CI/CD | **(Session 2)** GitHub Actions (automatický deploy při merge do `main`) |
| Testy | **(Session 3)** Playwright – nainstalován, testy nenapsány |
| **PDF processing** | **pdf.js 3.11.174** (UMD build z cdnjs) – extrakce textu z PDF pro import **(Session 7.0)** |

### Poznámka k pdf.js
- ⚠️ Verze 4.x je pouze ESM, nefunguje v klasickém `<script>`

### Evoluce stacku napříč sessions
| Vrstva | Session 1 | Session 2 | Session 3 | Session 7 |
|--------|-----------|-----------|-----------|-----------|
| Frontend | Vanilla JS + HTML/CSS, **single HTML soubor** (~10 000 řádků) | HTML5, CSS3, Vanilla JS – **multi-file** | Vanilla JS, HTML, CSS – bez frameworku, **19 modulů** | **22+ modulů**, nové sekce (Session 7.1) |
| AI proxy | Cloudflare Worker v2 | Cloudflare Worker (Node.js) | **Cloudflare Worker v4** → Claude Sonnet API | **Worker v5** (Session 7.1) |
| Hosting | GitHub Pages | Firebase Hosting | Firebase Hosting | Firebase Hosting |
| Email | — | — | **Resend.com API** přes Worker | Resend.com API |
| Verzování | — | GitHub (`main`/`dev`) | GitHub, větev `dev` | GitHub (`main`/`dev`) |
| CI/CD | — | GitHub Actions | — | — |
| Testes | — | — | **Playwright** (nenapsány) | Playwright (git chaos) |
| Offline | `localStorage` | — | — | — |

## Aktuální stav
- **Verze:** **(Session 1)** v6.27 &nbsp;·&nbsp; **(Session 2)** v6.36 &nbsp;·&nbsp; **(Session 3)** v6.41 &nbsp;·&nbsp; **(Session 6)** v6.48 &nbsp;·&nbsp; **(Session 7.1)** v6.50 &nbsp;·&nbsp; **(Session 8)** v6.65 &nbsp;·&nbsp; **(Session 9)** v7.02 &nbsp;·&nbsp; **(Session 10)** v7.31
- **URL (produkce):**
  - **(Session 1)** https://bcmilda.github.io/financeflow
  - **(Session 2 + 3)** https://financeflow-a249c.web.app (primary)
  - **(Session 6)** https://bcmilda.github.io/financeflow (secondary, větev `dev`)
- **GitHub:** https://github.com/bcmilda/financeflow
- **Cloudflare Worker:** https://misty-limit-0523.bc-milda.workers.dev
- **Firebase projekt:** financeflow-a249c
- **Stav:** Funkční, v aktivním vývoji
- **(Session 3)** **Přihlášení:** Google Sign-In – perzistentní session (uživatel se znovu nepřihlašuje)
- **(Session 3)** **Grafy:** CSS timing bug opraven – vyžaduje nahrání `helpers.js` v6.41
- **(Session 3)** **Email notifikace:** Nefungují plně – Resend free tier omezení (viz níže)
- **(Session 3)** **PIN:** Nastaven v settings, ale full-screen PIN pad chybí
- **(Session 6)** **Email:** ✅ Resend funguje – Worker v5, `RESEND_API_KEY` v Cloudflare Secrets, emaily dorazí na bc.milda@gmail.com
- **(Session 6)** **Sentry:** ✅ Nasazen – async loader před `</body>`, error tracking aktivní (DSN nastaven)
- **(Session 6)** **Firebase Rules:** ✅ Admin read přístup nasazen, 403 se nevrací

**(Session 7.0 update):** Verze v6.49–v6.50. PDF import přepsán na text extraction přes pdf.js.
Bubble chart základ implementován (4 varianty). Firebase Rules opraveny (referrals + referral_clicks).
Session workflow změna: od S7 se vytváří pouze patch-sessionN.md, ne celé soubory.
Playwright nainstalován ale způsobil git chaos (node_modules staged) – přidat do .gitignore.

**(Session 7.1 update):** Implementovány nové sekce – Plány a cíle (nakup.js rozšíření),
Budoucí platby (budouci.js), Finanční aktiva (assets.js), Report poradce (advisor.js).
Cloudflare Worker v5 nasazen s typem advisor_report. Session 7.1 TODO range: TODO-056–072+.

**(Session 9 update):** Verze v6.66–v7.02. COICOP systém (13 kruhů, adopce kategorií), AI pamatuje
mapování kategorií (categoryMappings Firebase), in-app notifikace budoucích plateb, velký refaktor
analýzy účtenek (item-level kategorizace, itemStats, cena/kg, shrinkflation), validace AI JSON,
globální error handler (TODO-006). TODO range: TODO-078–092.

**(Session 10 update):** Verze v7.06–v7.31 (26 verzí). Hlavní oblasti:
- **Finanční radar** – velká přestavba: včasné varování + predikce (konec měsíce, 3 měsíce, kvartál),
  denní graf (kumul/příjem/ideální tempo/predikce/denní sloupce), volné peníze, 4 sloupce „Kam směřuju",
  nadcházející platby po měsících (30/60/90), trend výdajů po týdnech od výplaty.
- **Predikce** – 3 kumulativní křivky (YTD/Předpoklad/Odhad), záložka Sezonalita (reál vs model),
  Spending Pace (aktuální vs historický průměr ke dni), skrytí prázdných podkategorií.
- **Komunita/COICOP** – 13 oddílů CZ-COICOP 2024, tříúrovňový strom, přepínač osoba/domácnost + OECD,
  rodinný souhrn (sčítání partnerů).
- **Finanční obraz** – FFR, inflace životního stylu, diverzifikace (HHI), Wealth Momentum, Asset Allocation.
- **Sdílení & Partneři** – read-only model (ADR-051).
- **Skóre** – sjednoceno na `computeHealthScores().overall`.
- **Účtenky** – split dle kategorií, varování budoucího data, itemStats.
- Nové ADR-049 až 054. Audit: 18 bodů přeznačeno ✅. Stripe blokován (IČO/OSVČ).

### Premium / Monetizace **(Session 3)**
- 30denní trial (manuální aktivace)
- Platební systém **není** implementován
- Plánovaná cena: **99 Kč/měsíc** nebo **699 Kč/rok**

### Implementované funkce
- ✅ AI analýza účtenek (Claude přes Cloudflare Worker)
- ✅ COICOP engine (13 skupin, keyword matching)
- ✅ Split transakce
- ✅ Import CSV / XLSX / PDF
- ✅ Admin panel (keyword engine, corrections, low confidence, stats)
- ✅ PDF import – text extraction přes pdf.js 3.11.174 + chunking **(Session 7.0)**
  - Worker typ: bank_statement_text (vedle stávajícího bank_statement)
  - Dávkování: 15 stránek/volání, výsledky se slučují
  - 🔗 Souvisí s: bugs.md OPEN-003 (vyřešeno), architecture.md Worker typy
- ✅ Bubble chart vizualizace výdajů – 4 záložky v dashboardu **(Session 7.0)**
  - A) Cluster, B) Drill-down (3 úrovně), C) Gradient+osa, D) Treemap
  - Sdílené subkategorie: gradient okraj + 🔗 + drill-down na všechny rodiče
  - 🔗 Souvisí s: TODO-053, TODO-060
- ✅ Firebase Rules – referrals + referral_clicks uzly přidány **(Session 7.0)**
- ✅ Plány a cíle – záložka v Nákupním seznamu, progress bar, deadline **(Session 7.1)**
  - Firebase: goal_deposits/{id}
  - 🔗 Souvisí s: TODO-056, BUG-S71-02
- ✅ Virtuální peněženka – přehled cílů v sekci Peněženky **(Session 7.1)**
- ✅ Budoucí platby – timeline ze šablon + narozenin + cílů + dluhů **(Session 7.1)**
  - 🔗 Souvisí s: TODO-058
- ✅ Finanční aktiva – nová sekce assets.js **(Session 7.1)**
  - 5 typů: nemovitosti, investice, vozidla, spoření, ostatní
  - computeAssetsNetWorth(D) – NIKDY nepřejmenovávať (kolize s premium.js)
- ✅ Net Worth výpočet – aktiva + peněženky − dluhy **(Session 7.1)**
  - 🔗 Souvisí s: DECISION-S71-02
- ✅ Report pro finančního poradce – záložka 📋 v měsíčním reportu **(Session 7.1)**
  - advisor.js, píše do #advisorContainer (NE do #reportContent)
  - 🔗 Souvisí s: TODO-059
- ✅ Cloudflare Worker typ advisor_report **(Session 7.1)**
- ✅ Sentry.io monitoring – async loader, error tracking, `setUser` po přihlášení **(Session 6)**
- ✅ Scoring v2 – 4 nezávislé složky: Cash Flow, Zadluženost, Rezerva, Spoření **(Session 8)**
  - 🔗 Viz `decisions.md` ADR-043, `formulas.md` sekce Scoring v2
- ✅ Import Editor – modal s 4 barevnými úrovněmi duplikátů **(Session 8)**
- ✅ isBalancing flag – KB EUR vyrovnávací transakce vyloučeny ze součtů **(Session 8)**
- ✅ Admin panel – správa členství (⏳ čeká na test s reálným uživatelem) **(Session 8)**
- ✅ Detektor úspor v2 – datum v labelu, 1 nález/transakce **(Session 8)**
  - 🔗 Viz `decisions.md` ADR-025, `architecture.md` sekce 14

### Známá omezení
- ⚠️ Monetizace (GoPay) není implementována
- ⚠️ PWA offline podpora pouze částečná (localStorage)

## Firebase konfigurace
```
apiKey:            AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A
authDomain:        financeflow-a249c.firebaseapp.com
databaseURL:       https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app
projectId:         financeflow-a249c
storageBucket:     financeflow-a249c.firebasestorage.app
messagingSenderId: 399807761148
appId:             1:399807761148:web:a20b1d9ae78aec23e7a579
Admin UID:         LNEC8VNB2QPwIv6WWQ9lqgR4O5v1
```

## Cloudflare Worker
```
URL:    https://misty-limit-0523.bc-milda.workers.dev
Secret: ANTHROPIC_API_KEY
CORS:   (Session 1) pouze https://bcmilda.github.io
        (Session 2) neuvedeno
```

**(Session 3)** Worker je nyní **v4** a routuje navíc requesty na **Resend.com API** (email).

**(Session 6 update):** Worker **v5** nasazen – CORS rozšířen o `bcmilda.github.io`, `RESEND_API_KEY` přesunut do Cloudflare Secrets, lepší Resend error logging.

## Resend (email) **(Session 3)**
```
Provider:     Resend.com (přes Cloudflare Worker)
Admin email:  bc.milda@gmail.com
API klíč:     re_UZf6...  [REDACTED – viz security incident, klíč byl uniknut na GitHubu]
```

> ✅ **(Session 6 update):** Resend klíč rotován a přesunut do Cloudflare Secrets jako `RESEND_API_KEY`. Emaily fungují. Prefix původního uniknutého klíče: `re_UZf6...` (deaktivován).

### Resend free tier omezení
- `from` = pouze `onboarding@resend.dev`
- `to` = pouze email registrovaný na Resend účtu (bez verified domény)
- **(Session 6 update):** Resend funguje přes `onboarding@resend.dev` → `bc.milda@gmail.com`. Doménová verifikace není potřeba díky opravě `premium.js` (auth header + payload struktura). EmailJS není potřeba.

## Důležité poznámky pro AI

### Workflow a verzování
1. **Verze se inkrementuje o 0.01** – vždy zkontroluj řádek 6 v `index.html` (`<title>FinanceFlow vX.XX</title>`)
2. **Commit vždy do větve `dev`**, nikdy do `main`
3. **Commit zpráva:** `vX.XX - stručný popis změn`
4. **Po commitu vždy push** a pak `firebase deploy --only hosting`
5. **Verzovací schéma:** bug fix → +0.01, nová feature → +0.01 (od v6.11), milestone → +1.00

### Architektura a struktura souborů
Více souborů – `index.html` + samostatné JS moduly (Session 3 specifikuje **19 modulů**), kritické pořadí načítání.

6. Pořadí JS souborů je kritické – viz `architecture.md`, `firebase.js` musí být **POSLEDNÍ**
7. `firebase.js` používá `type="module"` – nelze přesunout výše v pořadí skriptů
8. Největší past: prázdný `<script>` tag z původního HTML se opakovaně vracel do `index.html` – vždy zkontroluj konec souboru

#### Script pořadí v `index.html` (Session 3: 19 souborů, nesmí být změněno)
```
app.js → helpers.js → charts.js → stats.js → transactions.js → projects.js
→ premium.js → ui.js → debts.js → ai.js → receipts.js → duplicates.js
→ settings.js → share.js → sms-import.js → kalendar.js → nakup.js
→ admin.js → import.js → firebase.js
```

**(Session 7.1 update):** Nové soubory přidány ZA nakup.js, PŘED admin.js:

```
app.js → helpers.js → charts.js → stats.js → transactions.js → projects.js
→ premium.js → ui.js → debts.js → ai.js → receipts.js → duplicates.js
→ settings.js → share.js → sms-import.js → kalendar.js → nakup.js
→ budouci.js → assets.js → advisor.js
→ admin.js → import.js → firebase.js
```

Celkem: 22+ JS souborů. firebase.js musí být vždy POSLEDNÍ s type="module".

#### Konvence názvu souboru
Filename je vždy `index.html` (commit do `dev`).

### Code quality – co NIKDY nedělat
9. **Nikdy** nedefinovat funkce uvnitř jiných funkcí (nested function declarations)
10. **Nikdy** volat `renderXxx()` z `oninput` handleru – blikání a ztráta focusu
11. **Vždy** používat `addEventListener()` pro komplexní formuláře

### COICOP engine – globální scope
- `COICOP_GROUPS_DEF`, `COICOP_KEYWORDS`, `COICOP_CATEGORY_MAP`, `mapToCOICOP()` musí být **globální** (ne uvnitř jiné funkce)
- `buildCompareTab()` potřebuje `householdSize` jako **explicitní parametr** (není v closure)
- `guessReceiptCategory()` musí být **globální** (ne uvnitř `buildReceiptPreviewHTML`)

### UI specialitky
- Overlay klik **nezavírá** `modalSplit` – výjimka v event handleru
- Split children se nezobrazují samostatně – filtr: `!t.splitId || t.splitParent`

### Data a importy
- **KB CSV** je v kódování `windows-1250`, header je na řádku 16 (přeskočí metadata)
- **(Session 3)** `t.amt` vs `t.amount` – `saveTx` ukládá obojí: `{amount: amt, amt}`. Vždy čti `t.amount || t.amt || 0`.

### Historické bugy – VŽDY zkontrolovat před úpravou **(Session 3)**
- **`premium.js` balance -1** – starý fragment `sendContactForm` zůstává v souboru. Vždy začínej od `uploads/premium.js` jako základu, ne od `outputs/`.
- **`settings.js` NESMÍ přepisovat `applySettings()`** – `_origApplySettings = applySettings`, pak přepsaná funkce volá sebe → nekonečná rekurze. `renderSettingsPage()` volá `ui.js` přímo.
- **`computePersonalSeason` / `detectTrend` / `computeYearForecast`** – definovány v `helpers.js` na konci souboru. Pokud chybí (špatný upload) → predikce se rozpadnou.
- **Grafy root cause** – `.page{display:none}` v CSS. `showPage()` volá `renderGrafy()` synchronně před CSS reflow → `canvas.parentElement.clientWidth = 0` → prázdné plátno. **Fix:** `requestAnimationFrame(() => setTimeout(() => renderPage(), 50))` v `showPage` pro grafy.
- **Cache busting** – po každé změně JS aktualizuj `?v=sha256hash` v `index.html`.

### Validace
- **Při opravě souboru** – vždy zkontroluj syntax: `node --check soubor.js`
- **Po editaci `index.html`** – ověř, že verze v řádku 6 sedí a soubor není ořezaný
- **(Session 3)** Kontroluj brace balance `{` vs `}` po každé změně
- **(Session 3)** Aktualizuj `?v=hash` v `index.html` po každé změně JS souboru

### Pravidla ze Session 7.0
- **Patch-only workflow:** AI vytváří pouze `patch-sessionN.md` se změnami, nikdy celé .md soubory **(Session 7.0)**
- **Číslování TODO:** Vždy ověřit poslední číslo grep-em v `todo.md` před přidáním nového **(Session 7.0)**
- **Chaining souborů:** V rámci session vždy chain editací z předchozích outputs, NIKDY znovu kopírovat z `/mnt/project/` **(Session 7.0)**
- **Session 7.0 TODO range:** TODO-049 až TODO-055
- **Session 7.1 TODO range:** TODO-056 až TODO-072+

### Kritická pravidla ze Session 8 **(Session 8)**
- **max_tokens je OUTPUT limit**, ne context window. Claude Sonnet 4 context = 200k tokenů.
- **isBalancing flag** – KB EUR transakce: `incSum()`/`expSum()` musí filtrovat `!t.isBalancing`
- **AI Rate Limiting (TODO-075)** – bez implementace je Worker otevřený pro zneužití. Viz ADR-041.
- **Bubble chart (TODO-076)** – vizuálně nepoužitelné, nutno přepsat pozicování
- **Stripe Payment Links (TODO-073)** – `REPLACE_ME` konstanty v `donate.js` musí být vyplněny

### Kritická pravidla ze Session 7.1
- **NIKDY nekopírovat z /mnt/project/** pokud jsi soubor v téže session už upravoval **(Session 7.1)**
- **computeNetWorth() konflikt** – premium.js: computeNetWorth(D)→{rows,total,totalDebt} / assets.js: computeAssetsNetWorth(D)→{totalAssets,totalWallets,netWorth}. Nikdy nepřejmenovávát! **(Session 7.1)**
- **renderAdvisor() je async** – volat vždy přes setTimeout(..., 30) po el.innerHTML **(Session 7.1)**
- **advisorContainer** – advisor.js píše do #advisorContainer (uvnitř reportContent) **(Session 7.1)**
- **_reportPeriod** – stav záložky reportu ('7D'|'1M'|'3M'|'6M'|'12M'|'advisor'), funkce reportSetPeriod(p) **(Session 7.1)**
- **bubbleChartWrap** – id elementu pro bubble chart (nahradil donutCanvas+donutLegend) **(Session 7.1)**
- **SHARED_NAMES** – Set jmen podkategorií vyskytujících se ve 2+ kategoriích **(Session 7.1)**
- **bPos(n,cx,cy,r)** – helper pro rovnoměrné rozmístění bublin do kruhu **(Session 7.1)**

## .gitignore doporučení **(Session 7.0)**

**(Session 7.0 – přidat do .gitignore):**
```
node_modules/
.firebase/
.claude/
.specstory/
ai_memory/
skills/
```

## Nasazení workflow **(Session 3)**
```bash
# 1. GitHub: nahrát js/*.js + index.html do dev větve
# 2. firebase deploy --only hosting
# 3. Prohlížeč: Ctrl+Shift+R (hard refresh)
# 4. Cloudflare Worker: Dashboard → Workers → Edit → Deploy
# 5. Firebase Rules: Console → Realtime DB → Rules → Publish
```

## Jak má AI pomáhat
- Opravovat konkrétní soubory (ne celý projekt najednou)
- Vždy ověřit syntax před předáním souboru
- Inkrementovat verzi správně
- Ptát se na kontext, pokud není jasný
- Nemazat existující funkce při přidávání nových
- Při editaci velkého souboru – editovat jen relevantní část, ne celý soubor
- Preferovat Python skripty pro editaci souborů (přesnější než `str_replace` na velkých souborech)
- Vždy pracovat s nejnovějším `index.html`
- **(Session 3)** Opravovat bugy vždy na základě `uploads/` souborů (aktuální Firebase verze), nikdy z `outputs/`
- **(Session 3)** Před úpravou přečíst aktuální verzi souboru – nikdy nepředpokládat obsah
- **(Session 3)** Upozornit, pokud změna ovlivňuje script pořadí nebo závislosti mezi moduly

## Provozovatel
**Milan Migdal** – bc.milda@gmail.com – Ostrava, CZ

---

## 🚀 Session 11 – Aktuální stav (v7.50 → v7.69) **(2026-06-08/09)**

### Doména a infrastruktura (LIVE)
- **financeflow.cz** ostrá (WEDOS DNS, Firebase Hosting). Struktura: `/` = landing (index.html), `/app` = aplikace (app.html), `/legal` = privacy. `<base href="/">` v app.html, rewrites ve firebase.json.
- **Email:** Resend (odesílání, doména financeflow.cz, EU region, DKIM/SPF/DMARC verified) + ImprovMX (příjem, info@→bc.milda@gmail). Worker sender = info@financeflow.cz.
- **GA4:** G-F2Z8DK4RR0 na landing i app (anonymize_ip, app send_page_view:false + manuální page_view v showPage).
- **Affiliate+Partner SJEDNOCENO:** jeden `?ref=KÓD` odkaz dělá affiliate i partnerské párování (pairPartners resolve referrals/{ref}/uid → +50 bodů, dedup partner_bonus/). Staré ?partnerOf=UID zachovány pro zpětnou kompat.

### Landing page v4
Outcome-framing (ne feature-list). Sekce: hero s receipt-breakdown WOW mockup, nepřítel "finanční slepota", user journey Den 1→30, banka-vs-FinanceFlow, founder story, FOMO pricing (zakládající 49 Kč), viral score card, testimonials (placeholder).

### Receipt (Analýza účtenek) – datový model lineTotal
- Položka: `price` (cena/ks nebo /kg), `qty`, `unit`, `lineTotal` (skutečně zaplaceno), `discount`. Helper `lineAmt(it) = lineTotal ?? price×qty` (zpětně kompatibilní).
- AI prompt (worker.js): PRAVIDLO 2 váhové (price=cena/kg, qty=hmotnost, lineTotal=zaplaceno), PRAVIDLO 3 sleva na samostatném řádku (lineTotal=po slevě), PRAVIDLO 5 ověření sum(lineTotal)≈total.
- Transakce z účtenky ukládá receiptItems + receiptDate + receiptStore → 📷 badge rozbalí položky (Split styl) + 📷 tlačítko otevře konkrétní účtenku v Historii (openReceiptInHistory).
- Editace v Historii (rpSave) syncuje tagy + receiptItems do propojených transakcí (syncReceiptToTransactions).
- Obchody tab: bez edit/delete (patří do Historie), items grid Položka|Kč|Mn.

### Split – double counting OPRAVENO (FIX-120)
Split parent (celá částka) + children (rozpad) se počítaly dvakrát. Filtr `!t.splitParent` přidán na 5 míst: getActual/incSum/expSum (helpers.js), allExpTxs (ui.js), měsíční index (transactions.js), prevYearTotal/allTotal/allIncome (stats.js). Split parent se NIKDE nezapočítává.

### Render architektura – KRITICKÉ pro Session 12
- **Anti-flicker _dataSig:** renderPage() přeskočí re-render když signature nezměněna. _dataSig sleduje: počty tx/debts/wallets/assets/categories + sumy (tx amount, asset value, debt remaining, wallet balance, goals, tagy/subcat délka).
- **save() vždy nastaví _renderForce=true** → user akce vynutí render (jinak změny wallet/cíle/tagy/subcat se neprojeví ihned).
- **POZOR past:** inline editory v seznamech (receipt editor v Historii) jsou křehké – Firebase sync spustí renderPage→renderUctenky→přepíše slot. Řešení: flag `window._receiptEditorOpen` → renderUctenky() přeskočí dokud je editor otevřený.

### Virtuální peněženka v převodech
"Převod mezi peněženkami" má optgroup 🎯 s cíli (D.wishes filtr isGoal). doTransfer zpracuje `goal:ID` → výdaj z peněženky + vklad do goal_deposits/{id}.

### Verzování – POZOR
Banner "Verze X.YY" v O aplikaci je formát `>Verze X.YY<` (FIX-125 – sed pattern byl špatný, banner zaseknutý na 7.55). 4 atomické kroky: title, sidebar, banner, VERZE_LOG + cache hashe + CACHE_NAME v sw.js.

### Push notifikace – STÁLE OTEVŘENO (TODO-119, 🔴)
Push se zobrazí jen v aplikaci, ne jako systémová notifikace telefonu. Subscription v RTDB jen z Firefox/Windows. Náš systém = VAPID přímo přes Cloudflare Worker (ne FCM). Ověřit: push_subs/ mobile endpoint, VAPID klíče v Cloudflare, mobile subscribe flow.

### Otevřené úkoly po S11
- TODO-117: Slevy z účtenek → Nákupní seznam (discount pole hotovo, propojení čeká)
- TODO-118: "Upravit split" UI button
- TODO-119: Push notifikace na mobil (🔴)
- Google Play TWA wrapper, Stripe (čeká na živnost)

### Naučené vzory (explanations.md)
1. Split double counting – audit VŠECH agregací, ne jen jedné
2. Anti-flicker _dataSig – save() musí vynutit render + signature musí pokrýt sledované hodnoty
3. String vs Array tagy – `(x||[]).length` truthy i pro string → `Array.isArray()`
4. Focus guard – blokovat re-render jen na text inputech, ne selectech
5. Inline editor v seznamu – chránit flagem před Firebase re-renderem

---

> ✅ **Vyřešeno (Session 6):** S1 používala single HTML + GitHub Pages. S2+ přešly na multi-file + Firebase Hosting. Session 6 přidala GitHub Pages jako secondary z větve `dev`. Aktuální produkční verze: v6.50 (Firebase Hosting primary).

> ⚠️ **Přesun** – Session 7.1: přesun z 19 modulů na 22+ modulů

*Konsolidováno: 2026-05-24 | Sessions: 1 → 8 | Autor: Milan Migdal + Claude*
*Aktualizace Session 11: 2026-06-09 | v7.69 | financeflow.cz LIVE*

---

# SESSION 12.1 (v7.70 -> v7.94)

- **v7.71–v7.94 (Session 12.1):** Runway do výplaty, produktová DB ČSÚ, COICOP správa, onboarding, email+heslo auth, bezpečnostní hlavičky, Nákupní DNA obchody, transfery jako pohyb majetku + šablona přesunu, mobilní transakce karty, průběžný zůstatek, slevy, finanční aktiva dle likvidity + track record, uvítací hláška, tier systém free/premium/pro + zámky, predikce/dashboard UI opravy, přepracovaný Radar „Kam směřuju".
- **Infra:** DNS na Cloudflare (štít před Firebase Hosting); ImprovMX příjem e-mailů funkční; Resend odesílání.
- **Pending:** rate limiting kvót (Firebase Admin SDK ve workeru), ceník UI, Stripe (živnost), Firebase App Check.

---

---

*Aktualizace Session 12.1: 2026-06-14 | v7.70 → v7.94 | FIX-129-146, TODO-122-136, ADR-060-064*


---

## Session 13 (v8.10 -> v8.24, 18.-20. 6. 2026)

Hlavni tema: izolace dat mezi uzivateli (kriticky fix), dotazeni cilu/prani, API tracking nakladu, vyjasneni COICOP mechanismu, kvalita pro nove uzivatele (cisty start, onboarding, napoveda).

Klicove soubory dotcene: app.js (resetAppState, seedData, getData), firebase.js (logout reset), settings.js (CSV export, mazani dat, bezove tema), premium.js (findCatIdByName, exportCSV), stats.js (zamcena kategorie, sdilene podkategorie, COICOP warning), admin.js (partner view, activity score, API tracking, komunitni aktivita, COICOP mapovani), ui.js (payType filtr, sloupce tabulky, vyhledavani, mesicni checklist), nakup.js + budouci.js (oprava cilu), worker.js (model fix, recordTokens), database_rules.json (welcomeMessage, aiUsage).

Nove soubory: napoveda.html.

Konvence zavedene: verzovaci hlavicka v kazdem souboru (v8.24), kategorie virtualnich presunu pres findCatIdByName.

---

*Aktualizace Session 13: 2026-06-20*

---

## Session 14–17 (v8.28 → v9.42) **(souhrnný dopočet, 2026-08-03)**

> Mezera S14–17 nebyla v context.md průběžně zapsána. Klíčové posuny: aktiva a majetek (S14), skórovací engine + splátkové simulace + TWA příprava (S15), Finanční obraz s predikcí (S16), **Stripe LIVE platby** — appka od Session 17 přijímá skutečné platby (S17).

## Session 18 (v9.42 → v9.78, 2026-08-03)

**Hlavní téma:** přestavba dvou nejpoužívanějších obrazovek (Finanční obraz, Měsíční report) do sjednocené, číslované podoby s vysvětlivkami u každé metriky — plus Životní mapa v Deníku a recenze přímo v aplikaci.

**Produktový posun:** aplikace teď na několika místech aktivně vysvětluje *proč* je číslo takové, jaké je (vodopád skóre, „Co to je" u každé podmetriky, milníky vysvětlující skoky v číslech) — méně syrových čísel, víc kontextu.

**Provozní posun:** objevila se a byla pojmenována mezera — **appka nemá žádnou pravidelnou zálohu dat** (TODO-208). Pro appku s aktivními platbami (od S17) je to teď reálné riziko, ne teoretické.

**Vývojový posun:** čtyři pády appky na produkci ve stejné session (vždy stejná třída chyby — proměnná použitá před svou platnou deklarací) vedly ke vzniku `tools/check_tdz.js`, mechanické kontrole nahrazující spoléhání na pozornost.

Klíčové soubory dotčené: `projects.js` (Finanční obraz, Měsíční report, Radar — většina session), `ui.js` (Souhrn výdajů, bublinové grafy), `premium.js` (recenze, skóre), `report.js` (přepracován na kategorie→podkategorie), `admin.js` (záložka Recenze, changelog), `charts.js` (heatmapy, matice), `app.html` (statický modal recenzí).

Nové soubory: `tools/check_tdz.js`, `PLAN-prijmy-pristi-mesic.md`.

---

*Aktualizace Session 18: 2026-08-03*

---

## Session 21 (2026-09-02 – 09-04) · v10.27 → v10.50

**Těžiště:** přestavba sdílení. Session začala jako úklid po S20 a skončila
u zjištění, že párování partnerů nefungovalo ani jednou z obou cest a že výřez
pro partnery obsahoval osobní deník.

**Nový modul:** `js/ucet.js` (stránka Můj účet). Celkem **40 modulů**.

**Klíčové změny v datovém modelu:**
- `users/{uid}/shared` je povolovací seznam, ne kopie s dírami (ADR-121)
- `users/{uid}/data` čte jen vlastník a admin (FIX-318)
- nový uzel `households/{hid}` — skupinová domácnost (ADR-122)
- `users/{uid}/invites/{token}` — pozvánky propojující obě strany (FIX-312)
- `users/{uid}/communityId` — pseudonym v komunitním přehledu (FIX-307)
- `stripeEvents/{eventId}` — idempotence webhooku (FIX-306)

**Rozhodnutí, která platí dál:**
- sdílení a rodinný souhrn jsou zdarma; za diamantem je jen to, co stojí peníze
- použitá peněženka a kategorie se archivují, nemažou
- přepínání profilů má jen admin
- localStorage klíče s osobním obsahem nesou uid

**Milan v S21 rozhodl:** Yomio model sdílení (součty za kategorie místo
jednotlivých transakcí) · skupina je tranzitivní · dvě domácnosti nelze sloučit ·
strop 6 členů · uživatelský panel nahrazuje modal profilu.


## Session 21 · druhá část (v10.51 – v10.59)

**Nový modul:** `js/vyplatnice.js` (celkem **41 modulů**).

**Výplatnice** — evidence pásek, grafy složení, detektor přesunu mezi základem
a prémiemi. Model ověřený na **19 skutečných páskách** Milana (02/2025 – 08/2026),
sedí do koruny.

**Zjištění, která změnila návrh:**
- páska pracuje se DVĚMA hodinovými sazbami (tarifní vs. PPÚ)
- pojistné se zaokrouhluje NAHORU, základ daně nahoru na stovky
- PENZ a DPS jsou průchozí, ruší se
- chybějící řádek ≠ nula → položky mají povahu (ADR-129)
- jednorázové odměny zkreslují průměr → detektor málem potvrdil hypotézu,
  se kterou uživatel přišel, a mýlil by se (SKILL 42)

**GDPR:** export podle čl. 15, náhrobky smazaných účtů, zrušení Stripu.

**Milanova data (pro kontext):** tarif 23 000 → 25 500 (06/2025) → 26 140
(01/2026). Obě zvýšení byla skutečná, prémie neklesly. Podíl pevné složky
kolísá 62–91 %, průměr ≈ 79 %.

---

# Session 22 (2026-09-12 až 2026-09-16) · v10.59 → v10.82

> Stav projektu po Session 22.

**Verze:** v10.82 (2026-09-16) · **Sessions:** 22 · **Modulů:** 42

## Co se v Session 22 změnilo v jádře **(Session 22)**
Skóre i Obraz mají nově konfiguraci vytaženou do dat (`_SCORING_V2`,
`_OBRAZ_V1` v `helpers.js`), takže se váhy a kotvy dají ladit v admin
simulátoru bez zásahu do výpočtu. Účtenka nově vytváří **jednu** transakci
místo několika. Přibyl modul `poznamky.js` (42. modul).

## Neověřeno v provozu **(Session 22)**
24 verzí bylo ověřeno jen v testovacím prostředí. Kompletní průchod načisto
(smazat data → naskenovat účtenky → zkontrolovat všechny karty) je TODO-263
s prioritou P1.

## Dva systematické audity **(Session 22)**
Schéma (37 polí `S.*`, 41 modulů) a řetězec účtenka → transakce → statistiky.
Výstupem je `tools/smoke_schema.js` — audit, který se opakuje sám.

---

# Session 24 (2026-09-26 až 2026-10-03) · v11.04 → v11.26

## Co se v Session 24 změnilo v jádře
- **Taxonomie výrobků** je nová páteř analýz nákupů (Mapa položek, Zdražování, inflace, statistiky, karty Reportu).
- **Čárové kódy** propojují výrobek napříč obchody; AI doplní český název a zařazení jednou pro celou komunitu.
- **Měřidla** (vozidla, energie a voda) – měření jako vlastnost transakce, nic se nezapočítá dvakrát (ADR-173).
- **Free má 3 účtenky měsíčně**, nástroje nad účtenkami jsou Premium (ADR-178).
- **Měsíční report** má schválený design pro Free (2 str.) a Premium (4 str. s AI) – napojení na data je TODO-317.

## Neověřeno v provozu
Milan má nasazenou v11.14; v11.15–v11.26 čekají na nasazení a vyzkoušení (TODO-322).

---

# Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61

## Co se v Session 25 změnilo v jádře
- **Stabilita dat:** Synchronizace slučuje po záznamech a nepřepisuje rozepsanou práci. Offline nic neztratí. Milan to
  zadal výslovně: „Chci stabilitu bez přepisování rozdělané práce.“ Viz ADR-195 až ADR-198.
- **Produktový katalog:** výrobek má čárový kód a tři názvy (EAN, přední strana obalu, český popisek). Dál balení,
  zařazení COICOP až do 5. úrovně a ceny v kraji od ostatních uživatelů.
- **Analýza nákupů:** nový modul 📐 Statistika položek a záložka 📦 Moje výrobky.
- **Report:** e-mailem jako PDF a AI komentář z ověřených čísel.
- **Google Play:** smazání účtu i s přihlašovacím účtem, veřejná stránka postupu a podklady `google-play.md` v3.

## Směřování (Milan)
- Cílovka zůstává česká. Překlady „by bylo fajn“, ale později (TODO-028).
- Zrychlení načítání zatím ne (TODO-327).
- Další na řadě je grafické ztvárnění ikon (TODO-323).

## Neověřeno v provozu
Na GitHubu `dev` je v11.30. Verze v11.31–v11.57 čekají na nasazení a vyzkoušení (TODO-332). Pořadí nasazení je
v `Summary_s25.md`.

## Dodatek v11.58–v11.60 (2026-10-09 večer) **(Session 25)**

- **v11.58:** vlastní ikony místo emoji, přiřazují se samy.
- **v11.59:** Měsíční report už netvrdí nulu u měsíce, který nejde změřit.
- **v11.60:** karta výrobku je jednotná a doplnit jde i položka bez kódu.
- **Směr (Milan):** interní databáze vlastních výrobků s jednou kartou všude a schvalováním jen nových karet a názvů (TODO-333/334). Milan si ji ještě promyslí.

## Dodatek v11.61 (2026-10-10) **(Session 25)**

- **v11.61:** Open Food Facts kartu jen doplňuje, lidské úpravy jsou zamčené (ADR-207).
- Každé políčko karty jde opravit, u výrobku s kódem pro všechny. U údaje je vidět, odkud je.
- 📦 Moje výrobky otevírají stejnou kartu jako Mapa položek (ADR-208).
- Směr: interní databáze je hlavní zdroj pro české výrobky, Open Food Facts doplňuje. Schválené karty jednou posílat i do Open Food Facts (TODO-336).

## Dodatek Session 27 (2026-10-19 až 2026-10-24) **(Session 27)**

- **Hodnocení podle měsíce:** Čistý majetek, rezerva i dluhy se počítají ke konci vybraného měsíce, ne k dnešku – přepnutí měsíce dává jiná čísla.
- **Data rozumí uživateli:** „Zeptej se svých dat“ odpoví na otázku vlastními slovy (káva, pečivo, jak často do obchodu), čísla počítá appka.
- **Méně automatiky, víc rychlé ruční opravy:** Milan odmítl slučovat výrobky podle obecného názvu („není brambor jako brambor“) – oprava názvu a zařazení přímo v kartě, chybné zařazení jako „past“ v datech.
- **Google Play:** web je v interním testování (TWA), Inbox (Android) funguje mimo Play.


## Session 28 (2026-10-26 až 2026-11-06) **(Session 28)**

- **Audit výpočtů:** 22 z 24 bodů opraveno (v12.25–v12.38): dluhy počítají jen jistinu, dnešek v místním čase, jeden limit a jeden základ příjmu, predikce bez „roční platby každý měsíc“, report se šablonami jako Příští měsíc, RPSN s poplatky, inflace proti průměrné roční míře ČSÚ, komunita přepočtená na velikost domácnosti, bezpečnost pravidel DB. Otevřené: míry spoření (bod 15), repo (bod 24).
- **Účtenka je zdroj pravdy pro svou transakci:** úprava jen v editoru účtenky, datum a obchod se přenášejí, transakce se rozdělí podle kategorií položek – statistiky, rozpočty a reporty počítají každou kategorii zvlášť.
- **Data z účtenky doslova:** AI zkratky nerozepisuje (výklad jen vedle), známé výrobky se poznají podle obchodu + zkratky i proti starším rozepsaným názvům.
- **Šetrnost k AI:** tip v AI rádci jednou denně, ne při každém otevření.
- **Příště:** editor účtenky (varianta B – vývoj dnešního), pokračování auditu (inflace z účtenek, Vozidla, AI texty, Komunita).


---

## Session 28 · dodatek (7.–8. 11. 2026) **(Session 28)**
- Milan schválil a dostal **nový editor účtenky** (varianta B, v12.42). Zelený tag se jmenuje **Druh**.
- Na příští session: přesun do investic vs. zůstatek peněženky (TODO-384, nejdřív probrat), Cashback „Propojit s transakcí“ (TODO-385), „Opakovaná platba“ u běžné transakce (TODO-386), upozornění u zůstatku „ke dni“ (TODO-387), pokračování auditu (TODO-377).

---

## Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69 **(Session 29)**

- **Hlavní témata:** Průvodce, NutriDatabáze, Tracker, audit výpočtů S29 (inflace, AI, komunita), bezpečnostní kontrola B1–B10, Deník jako kniha (nový koncept), chytré pohledy, Finanční radar s jedním příjmem.
- **Nasazeno:** pravidla v12.61, worker v12.63, `firebase.json` s mikrofonem.
- **Milan čte na telefonu** – odpovědi krátké, výsledek první, cesta v appce u každé změny.
- **Příště:** kontrola v12.67–v12.69 na datech, Deník 3. část (TODO-395), otevřené body auditu (TODO-378, 379, 390), otázky v `doc/PLAN-SESSION-30.md`.

---

# Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav) **(Session 30)**

- Těžiště S30: 🥗 **Výživa** (co domácnost nakupuje – živiny, kJ/kcal, NOVA, palmový olej) nad účtenkami; sjednocení obchodů; přesnější predikce.
- Milan rozdělil Finanční deník do samostatné appky (nový projekt); FinanceFlow drží stávající Deník.
- Google Play: Milan je obchodník (prodej Premium). `legal.html` čeká na údaje provozovatele.

**(Session 30 – dokončení, 1.–4. 12., v12.89 → v12.95):**
- Druhá půlka S30: **Google Play** (deklarace, soulad, listing, angličtina, review účet) a **peníze, které nesedí** – Do výplaty se schodkem a odloženými penězi, kreditka, benefitní karta, platba více způsoby, dětské spoření, Podezřelé se semaforem.
- Milan uvádí do pořádku skutečná data účtu (zůstatek proti bance) a sbírá testery pro Google Play.
- **Příště:** `doc/PLAN-SESSION-31.md` – nejdřív sleva na celý nákup (TODO-409), kontrola v12.94–v12.95 na datech, Google Play.
