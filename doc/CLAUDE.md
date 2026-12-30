# FinanceFlow – Claude kontext

> **Zdrojový soubor (základ):** `CLAUDE(1).md` (Session 6 verze)
> **Aplikované patche Session 6:** sekce CLAUDE.md ze souboru `patch_s6.md` (Session 6, 2026-04-23)
> **Doplnění Session 7:** nové JS soubory, počet modulů, pravidlo chainování (2026-05-15)
> **Datum poslední aktualizace:** 2026-08-24 (Session 19, druhá vlna) — viz `patch-session19-FINAL.md` a `OTEVRENE-body-s19.md`
> **Doplnění Session 23** (2026-09-25): tři nová pravidla v sekci „Pravidla pro AI asistenta" + sekce Session 23 na konci souboru.
> **Doplnění Session 25** (2026-10-09): na konci souboru nová sekce „Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61“ včetně dodatku v11.28–v11.30. Přehled v `doc/Summary_s25.md`.
> **Doplnění Session 27** (2026-10-23): na konci souboru sekce „Session 27 · v11.90 → v12.10“. Přehled v `doc/Summary_s27.md`, plán `doc/PLAN-SESSION-28.md`.
> **Doplnění Session 27** (2026-10-26): dodatek v12.11–v12.12 na konci souboru.
> **Doplnění Session 30 (průběžně)** (2026-11-28): na konci souboru sekce „Session 30 · v12.70 → v12.87 (průběžný stav)“. Přehled v `doc/Summary_s30.md`.
> **Doplnění Session 30 – konec** (2026-12-05): na konci souboru „Session 30 · dokončení v12.88 → v12.95“. Plán další session `doc/PLAN-SESSION-31.md`.

> **DŮLEŽITÉ:** Tento soubor obsahuje pouze základní přehled. Pro plný kontext si přečti relevantní `.md` soubory ve složce `doc/` podle potřeby a aktuálního úkolu.

## Session start — povinné čtení

Na začátku každého sezení si přečti následující soubory, než začneš cokoliv dělat:

1. Tento soubor (`CLAUDE.md`), hned potom [`OTEVRENE-UKOLY.md`](OTEVRENE-UKOLY.md) – co je na řadě, co čeká na Milana a co nedělat (od Session 31)
   - **Pravidla z v13.23 (S31):**
     - Součty příjmů a výdajů jen přes `incSum` / `expSum`, u vlastní smyčky filtr `txDoSouctu(t)`. Samotné `t.type === 'expense'` započítá přesuny a rozdělené účtenky dvakrát (chyba Kalendáře a Projektů do v13.22).
     - Prázdný `catch {}` nepsat: `catch (e) { if(typeof ffChyba==='function')ffChyba(e,'soubor:funkce'); }` (konzole + Sentry).
     - Finanční obraz má jedno skóre 0–200 (`computeObrazV1`), vývoj `obrazV1Historie`, body složek `obrazV1Prispevky`.
     - Anonymní přihlášení ve Firebase používá FinanceFlow Inbox – nevypínat; vynucení App Check pro databázi by ho odstřihlo.
     - Archivovaná kategorie (`c.archived`) nepatří do nabídek, ve starých transakcích zůstává.
2. **Firebase Security Rules** — [`database.rules.json`](https://github.com/bcmilda/financeflow/blob/dev/.github/workflows/database.rules.json) — pravidla přístupu k Realtime Database
3. **Cloudflare Worker** — [`worker.js`](https://github.com/bcmilda/financeflow/blob/dev/cloudflare-worker/worker.js) — proxy vrstva mezi aplikací a externími API

---

## Projekt

**FinanceFlow** je webová aplikace pro správu rodinných financí (příjmy, výdaje, půjčky, projekty, AI analýzy). Postavená jako SPA (Single Page Application) — čistý HTML/CSS/JS bez frameworku, backend je Firebase.

## Architektura

- `index.html` — hlavní a jediný HTML soubor (SPA)
- `css/styles.css` — veškeré styly
- `js/` — 37 modulů **(Session 18, 2026-08-03)** (charts.js, admin.js, ai.js, budouci.js, assets.js, advisor.js, report.js, inflace.js, review.js, atd. — počet ověřen `ls *.js | wc -l`, dřívější čísla 25/33 v tomto souboru byla zastaralá)
- `firebase.json` — Firebase Hosting konfigurace
- `doc/` — plný kontext projektu, přečti si relevantní `.md` soubory podle potřeby a aktuálního úkolu
- `docs/` — pracovní složka Claude Code pro poznámky a dočasné soubory

### Pravidla pro složku `doc/` (originální, chráněná)
- **Nikdy nepřepisuj ani nemaž existující obsah**
- Lze pouze dopisovat nové informace, konsolidovat nebo aktualizovat
- Před jakýmkoliv importem nebo aktualizací se vždy zeptat vlastníka a počkat na potvrzení
- Pokud najdeš konflikty nebo rozpory, sepiš je a nejdříve provedeme diskusi a úpravy — teprve potom import

### Soubory v `doc/`
- `GLOSSARY.md` — slovník pojmů a zkratek používaných v projektu
- `SECURITY.md` — bezpečnostní pravidla, správa API klíčů, Firebase Security Rules
- `architecture.md` — technická architektura aplikace, struktura souborů a modulů
- `bugs.md` — seznam známých chyb, jejich stav a poznámky k opravám
- `context.md` — obecný kontext projektu, cílová skupina, záměr a směřování
- `decisions.md` — architektonická a produktová rozhodnutí s odůvodněním
- `explanations.md` — technické vysvětlivky a poznámky k implementaci
- `features.md` — přehled funkcí aplikace, jejich stav a popis
- `todo.md` — seznam úkolů, priorit a otevřených bodů
- `VERSIONING.md` — pravidla verzování aplikace a dokumentace, change preview workflow **(Session 6)**
- `UPDATE_RULES.md` — pravidla pro aktualizaci .md souborů, konsolidační postupy **(Session 7)**

### Pravidla pro složku `docs/` (pracovní, Claude Code)
- Volný přístup — lze vkládat, přepisovat i mazat dle libosti
- Slouží pro poznámky, rychlé náhledy a pracovní podklady před implementací do `doc/`

## Pravidla pro AI asistenta **(Session 6)**

- **O aplikaci banner** – sekce `page-oAplikaci` v `index.html` obsahuje hardcoded verzi.
  Při každé změně verze **VŽDY** aktualizovat také tento banner (hledej `Verze 6.XX`).
- **Patch-only workflow** – AI vytváří pouze `patch-sessionN.md` se změnami, nikdy celé `.md` soubory.
  Celé soubory zbytečně spotřebovávají tokeny a zvyšují riziko přepsání historických dat.
- **Chainování souborů (KRITICKÉ)** – VŽDY pracovat s vlastním posledním výstupem. NIKDY znovu kopírovat z `/mnt/project/` pokud byl soubor v téže session upraven. Viz `UPDATE_RULES.md` sekce 6.
- **Kolize funkcí** – před přidáním nové funkce ověřit grep-em. Kritické: `computeNetWorth()` (premium.js) vs `computeAssetsNetWorth()` (assets.js) — NIKDY přejmenovávat. Viz `decisions.md` ADR-036.
- **Nové JS soubory pořadí** – za `nakup.js`, před `admin.js`: `budouci.js` → `assets.js` → `advisor.js`

- **Hlášení změn s CESTOU v appce (S23)** – u každé upravené karty uvést, kde ji uživatel najde:
  „Opravil jsem kartu: cesta: Finanční obraz → Kam směřuju". Stejně ve VERZE_LOG i v patchi.
  Důvod: v appce jsou karty se stejným názvem na různých místech. Viz SKILL 54.

- **Bump jen SKUTEČNĚ změněných souborů (S23)** – přepsaná hlavička změní hash a vynutí zbytečné
  nahrání souboru, ve kterém se nic nestalo. Po bumpu ověřit VŠECHNY ?v= hashe v app.html,
  ne jen ty měněné. Nasazení pouze worker.js (Cloudflare) NEZVYŠUJE verzi appky – hlavička
  workeru se srovná s nejbližším vydáním appky. Viz VERSIONING.md.

- **Před nasazením vždy `node tools/check_tdz.js <změněné soubory>`** – v S23 dvakrát odhalil
  chybu, která by shodila celou stránku (volání neexistující funkce, kód vložený do špatné funkce).

## Firebase

- **Projekt ID:** `financeflow-a249c`
- **Hosting:** Firebase Hosting
- **DB:** Realtime Database (`financeflow-a249c-default-rtdb.europe-west1`)
- **Auth:** Google Sign-In + anonymous

## Git workflow

```
claude/session-branch  →  dev  →  main
       (moje změny)     (test)   (produkce)
```

- `dev` → automatický preview deploy (GitHub Actions) při každém push
- `main` → live deploy (GitHub Actions) při každém push
- Merge `dev` → `main` provádí vlastník (bcmilda) po otestování

## Konvence

- Verze v titulku `index.html`: `<title>FinanceFlow vX.XX</title>`
- Changelog verzí: pole `VERZE_LOG` v `js/admin.js` (záložka Verze v admin panelu)
- Při každé změně zvýšit verzi a přidat záznam do `VERZE_LOG`
- `.env` obsahuje `RESEND_API_KEY` — nikdy necommitovat (je v `.gitignore`)
- Admin panel přístupný pouze pro UID: `LNEC8VNB2QPwIv6WWQ9lqgR4O5v1`

## Push na GitHub

Přímý `git push` přes proxy nefunguje (403). Použít GitHub API přes Python + PAT:
```bash
python3 -c "... urllib.request PUT na api.github.com/repos/bcmilda/financeflow/contents/..."
```
PAT uložen uživatelem, vždy vyžádat před push operací.

## Aktuální stav (Session 10)

- **Verze:** v7.31 (26 verzí v7.06–v7.31 v Session 10)
- **Moduly:** 25 JS souborů (žádný nový v S10 – jen úpravy stávajících, hlavně projects.js, transactions.js, charts.js, admin.js, receipts.js, assets.js)
- **Hlavní oblasti S10:** Finanční radar (predikce, denní graf, Kam směřuju, 30/60/90 platby, Spending Pace), Komunita 13 oddílů CZ-COICOP + OECD, sdílení partnerů, Finanční obraz (FFR/inflace/diverzifikace/momentum/Asset Allocation).

## Naučené skilly (CLAUDE_SKILLS.md – dodržovat při KAŽDÉ úpravě)

> ⚠️ **NIC NEMAZAT BEZ ZEPTÁNÍ (SKILL 144, Milan 30. 12. 2026).** Když úprava odebere kartu, údaj, tabulku, graf, tlačítko nebo funkci, kterou Milan nechtěl odebrat, nejdřív se zeptat a vypsat, co zmizí. Před každou dodávkou `python3 tools/co_zmizelo.py` a v hlášení řádek „Odebráno: …“ nebo „Neodebráno nic“.

1. **Text/barvy:** na tmavém pozadí NIKDY `var(--text2)`/`var(--text3)` pro důležitý text – volit světlejší (#a8aec8+), větší, barevnější.
2. **Grafy:** osa X i Y s popisky, legenda, tooltip/interaktivita, data nepřekreslují osy. SVG malý viewBox + width:100% → max-width + preserveAspectRatio. Canvas → měřit šířku přes requestAnimationFrame+fallback.
3. **Problikávání:** anti-flicker guard (_dataSig), debounce renderPage, ověřit při přepnutí měsíce.
4. **Reaktivita:** grafy/výpočty vázat na `S.curMonth`/`S.curYear`, ne na `today`.


---

## Session 11 – aktualizace onboarding poznámek

### Aktuální stav projektu (Session 12 start)
- **Verze:** v7.69 | **Doména:** financeflow.cz (LIVE) | **Datum:** 2026-06-09
- **GitHub:** `bcmilda/financeflow` (private, branch `dev`)
- **Firebase projekt:** `financeflow-a249c` (RTDB europe-west1)
- **Admin UID:** `LNEC8VNB2QPwIv6WWQ9lqgR4O5v1`
- **Cloudflare Workers:** AI proxy (`misty-limit-0523.bc-milda.workers.dev`), Push (`financeflow-worker-push.bc-milda.workers.dev`)

### Kritická pravidla (aktualizovaná S11)

#### Version bump – VŠECHNY 4 kroky (OPRAVENO S11)
```bash
# 1. title tag
sed -i 's|v7.68</title>|v7.69</title>|' app.html
# 2. sidebar logo  
sed -i 's|v7.68 · Premium|v7.69 · Premium|' app.html
# 3. O aplikaci banner (POZOR: pattern musí mít >< závorky!)
sed -i 's|>Verze 7.68<|>Verze 7.69<|' app.html
# 4. VERZE_LOG + cache hashe + sw.js CACHE_NAME
```
Ověření: `grep -o 'Verze 7.69' app.html` musí najít shodu.

#### File chaining (nezměněno)
- Vždy edituj z `/mnt/user-data/outputs/`, nikdy z `/mnt/project/` (read-only originals)
- Po každém `str_replace` re-view souboru před další editací
- Windows `\r\n` line endings → použij Python skript místo str_replace

#### Render architektura – nová pravidla (S11)
- `save()` vždy nastaví `_renderForce = true` → user akce = vždy re-render
- `_dataSig()` musí pokrývat VŠECHNY sledované hodnoty (tx, wallets, goals, tagy)
- Inline editory v seznamech: chraň flagem (`_receiptEditorOpen`) před Firebase re-renderem
- Anti-flicker guard blokuje jen TEXT inputy, ne SELECT/button

#### Split double counting (S11)
- VŽDY filtruj `!t.splitParent` ve VŠECH agregacích (getActual, incSum, expSum, allExpTxs, stats...)
- Oprava v jednom místě nestačí – audituj CELÝ codebase

#### Array vs String tagy (S11)
- Nikdy `(x||[]).length` – truthy pro string. Vždy `Array.isArray(x)`
- Array tagy = manuální (modré), String tagy = z účtenky (zelené)

### Soubory nasazení
**Firebase hosting (`firebase deploy --only hosting`):**
14 tracked files: `styles.css`, `app.html`, `sw.js`, `js/app.js`, `js/helpers.js`, `js/ui.js`, `js/transactions.js`, `js/charts.js`, `js/stats.js`, `js/premium.js`, `js/projects.js`, `js/receipts.js`, `js/settings.js`, `js/assets.js`, `js/advisor.js`, `js/admin.js`, `index.html`

**Cloudflare (manuálně přes Dashboard):**
`worker.js` (AI proxy + receipt prompt), `worker-push.js` (push notifikace)

### Otevřené priority pro Session 12
1. 🔴 **Push notifikace na mobil** (TODO-119) – ověřit push_subs/ mobile endpoint + VAPID
2. 🟡 **Slevy z účtenek → Nákupní seznam** (TODO-117) – discount pole hotovo, propojení čeká
3. 🟡 **Google Play TWA wrapper** (TODO-113) – bubblewrap + assetlinks.json
4. 🟡 **Stripe** (TODO-073) – čeká na živnost

---

*Aktualizace Session 11: 2026-06-09 | v7.69*

---

## Session 15 (2026-07-02 → 2026-07-06, v8.57 → v8.74)

> Aktualizace pravidel a stavu projektu pro příští session.

### Aktuální stav projektu (konec Session 17 / start Session 18)
- **Verze:** v9.42 | **Doména:** financeflow.cz (LIVE) | **Datum:** 2026-08-01
- **JS modulů:** 37 (+ `report.js`, `inflace.js`, `review.js` ze Session 17)
- **💳 PLATBY SPUŠTĚNY** — Stripe webhook, Payment Links, zakládající cena 99 Kč/990 Kč pro prvních 100, Customer Portal, Audit plateb v admin panelu
- **Ceník:** Free 0 · Premium 149 Kč/měs (1490/rok) · Pro 299 Kč (zatím „Brzy") · zakládající 99/990
- **Trial:** 30 dní, **bez karty**, nepřeklápí se automaticky (ADR-064). Trial ve Stripe se NEPOUŽÍVÁ.
- **Nasazují se ZVLÁŠŤ:** `worker.js` (Cloudflare) · `database_rules.json` (Firebase Console) · `.nojekyll` (kořen repa, řeší pád GitHub Pages buildu)

### ⚠️ Kritická pravidla ze Session 18 (detaily v CLAUDE_SKILLS.md SKILL 23–25)
- **`node --check` nezachytí "použito před deklarací" (TDZ)** (SKILL 23) — čtyři pády appky na produkci ve stejné session, vždy stejná chyba. Spouštět `node tools/check_tdz.js` PŘED každou dodávkou (vyžaduje `npm install --save-dev acorn acorn-walk` v repu, jednorázově).
- **Ověřovat názvy funkcí a CSS tříd v kódu, ne odhadovat** (SKILL 24) — `toast()` vs. skutečné `showToast()`, `modal-content` vs. skutečné `overlay`/`modal-head`. Grep před psaním, ne po chybě.
- **Postavit jen to, co řeší existující problém** (SKILL 25) — okno diff-read 12M postaveno a v téže session odstraněno, protože ho nikdo nepotřeboval. Zeptat se „máš tenhle problém?" dřív než na řešení.
- **Aktualizovat všechny dotčené `.md` soubory, ne jen 5–6 z 18** — Milan upozornil na S18, že GLOSSARY/SECURITY/architecture/context/explanations/VERSIONING/formulas/Resume zůstávaly týdny pozadu. Postup: viz `UPDATE_RULES.md`.

### ⚠️ Kritická pravidla ze Session 17 (detaily v CLAUDE_SKILLS.md SKILL 13–22)
- **Firebase `.write` KASKÁDUJE, `.validate` NE** (SKILL 13) — způsobilo díru, kterou si mohl kdokoli zapsat Premium zdarma. Data, která uživatel nesmí měnit, patří **mimo** `users/{uid}`.
- **Co není v pravidlech povoleno, je zakázáno** — nový uzel v kódu bez pravidel = tichý PERMISSION_DENIED (FIX-220 shodil celý trial).
- **`node --check` nestačí u refaktorů** (SKILL 14) — `ReferenceError` shodil celou aplikaci. Nutný runtime smoke test.
- **`window.open` musí být synchronní s klikem** (SKILL 15) — po `await` ho prohlížeč blokuje jako popup.
- **Nepsat znovu, co už existuje** (SKILL 17) — Inflace duplikovala výpočty ze Zdražování a znovu vyrobila už opravené chyby.
- **`txCZK` + vyloučení `splitParent`/`isBalancing`/`isTransferTx`** (SKILL 20) — třikrát v jedné session stejná chyba.
- **`lineTotal` je zdroj pravdy** (SKILL 19, ADR-059) — `price × qty` ignoruje slevy.

### Stav projektu (konec Session 15 / start Session 16) — historické
- **Verze:** v8.74 | **Doména:** financeflow.cz (LIVE) | **Datum:** 2026-07-06
- **GitHub:** `bcmilda/financeflow` (private, branch `dev`) – ⚠️ ověřit, zda Milan pushnul v8.58–v8.74 (18 verzí)
- **Firebase projekt:** `financeflow-a249c` (RTDB europe-west1)
- **Admin UID:** `LNEC8VNB2QPwIv6WWQ9lqgR4O5v1`
- **Cloudflare Worker:** `misty-limit-0523.bc-milda.workers.dev` (AI proxy, model `claude-sonnet-4-6`)
- **JS modulů:** 33 (oproti 25 v dřívějším CLAUDE.md – přibyly: kurzy.js, coicop.js, duplicates.js, offline-sync.js, push.js, worker-push.js, product-db.js, sms-import.js, donate.js, announcements.js, share.js, ai.js, import.js)

### Nová kritická pravidla ze Session 15 (viz CLAUDE_SKILLS.md SKILL 5–12 pro detaily)
- Jedinečnost vzoru před hromadným replace (SKILL 5) – způsobilo kritický produkční výpadek (FIX-189).
- Směr metriky (šipka) vs. hodnocení (dobře/špatně) – vždy dvě oddělené proměnné (SKILL 6).
- Sdílené helpery pro metriky na více místech: `computeMonthlyDebtPayments`, `computeEffectiveIncome`, `getIncActual` (SKILL 7–8).
- Normalizace vícero škál: vracet raw i normalizovanou hodnotu (SKILL 9).
- Balance `<div>` po přesunu HTML bloků (SKILL 10).
- GitHub vs lokální stav – ověřit na začátku session (SKILL 11).
- Audit všech spotřebitelů při změně zdroje výpočtu (SKILL 12).

### Kritická technická pravidla (kumulativně, beze změny ze Session 14 + nová)
- `S` deklarováno jako `let` v app.js — **nikdy `window.S`**.
- Nová pole v `S` musí být explicitně v `saveToFirebase` schématu.
- `position:sticky` selže při `overflow:hidden` na ancestor.
- Canvas grafy vyžadují hex barvy (ne CSS `var()`) + DPR škálování.
- Transakce vždy čteny jako `t.amount || t.amt || 0`.
- Split transakce: vždy filtrovat `!t.splitParent`.
- `isTransferTx(t)` vylučuje přesuny ze statistik, ne ze zůstatků peněženek.
- Version bump = title + sidebar + banner + CACHE_NAME + sha256 hashe + VERZE_LOG + hlavičky VŠECH změněných souborů.
- CRLF soubory (Python `io.open(newline='')`): assets.js, push.js, debts.js, premium.js, settings.js, budouci.js, share.js, worker.js, duplicates.js.

### Klíčové helpery ze Session 15 (helpers.js)
```javascript
txCZK(t, D)                    // částka transakce v CZK (amtCZK → fallback toCZK)
getIncActual(catId,sub,m,y,D)  // příjmová obdoba getActual (FIX-187)
computeMonthlyDebtPayments(D)  // sdílené splátky dluhů (FIX-188)
computeEffectiveIncome(D)      // sdílený efektivní příjem (FIX-188)
_SCORING                       // Milanovy plné bodovací tabulky (ADR-085)
msc_S1/msc_DTI/msc_DSTI/msc_S3/msc_S4/msc_BONUS  // lookup funkce nad _SCORING
baseCur()/czkToBase()/fmtB()/fmtBP()  // základní měna (ADR-080)
```

### Otevřené priority pro Session 16
1. **TODO-153** (🟡 P2): Stripe webhook implementace – čeká na Milanovo dodání Payment Link URL + `sk_test_/whsec_` klíčů do Cloudflare Secrets.
2. **TWA Google Play** – ikony hotové (v8.69), zbývá finalizace přes PWABuilder + Play Console upload.
3. Zvážit rozšíření Dluhového stres indexu o plné Milanovy tabulky i pro faktory "počet půjček" a "rizikové typy" (aktuálně vlastní 4-skoková logika, záměrně ponechána kvůli odlišné škále 0–100 kde víc = hůř).
4. **TODO-154** (🟢 P3): MacroDroid parser – odloženo, čeká na TWA nativní řešení.

---

*Aktualizace Session 15: 2026-07-06 | v8.57 → v8.74 | FIX-174–191 · ADR-079–085 · TODO-144–159*

---

## Kritická pravidla ze Session 19 (2026-08-21)

> Verze **v9.79 → v9.98** (20 verzí), **38 modulů** (nový `pristi.js`).
> Detail v `patch-session19-FINAL.md`, nové ADR-099 až ADR-108, SKILL 26–30.

### Nejdůležitější poučení

**Opravuješ-li VZOR, prohledej všechny jeho výskyty** (SKILL 27). FIX-073, FIX-119
i S16.13 opravily místo, kde se chyba ohlásila, ne vzor — proto tatáž chyba přežila
v `getHistAvg()` až do S19 a týkala se **celého predikčního enginu včetně finančního skóre**.

**Před opravou sdíleného výpočtu prověř všechny spotřebitele** (SKILL 12).
ADR-100 je případ, kdy by plošná oprava vrátila `totalSaved = 0` a poctivě spořícímu
uživateli by spadlo Finanční skóre až o 35 bodů.

**Nesbírej data, ze kterých nikdy nevznikne spolehlivá odpověď** (SKILL 28).
`t.enteredAt` zaveden ve v9.92 a o verzi později zrušen.

### Nové v datovém modelu
`t.currency` · `t.fxRef` · `t.fxRefDate` (pár s `amtCZK`, ADR-101) ·
`S.pristiCfg` · uzly `users/{uid}/activity` a `users/{uid}/backups`.
**Firebase pravidla se nemění** — vše kaskáduje z `users/$uid`.

### Nasazuje se zvlášť
`worker.js` (Cloudflare) — od v9.97 přijímá `/cnb?date=DD.MM.RRRR`.
Dokud se nenahraje, klient používá dnešní kurzy a nic se nerozbije.

### Před každou dodávkou
```bash
node tools/check_tdz.js js/*.js          # potřebuje vidět VŠECHNY moduly + app.html
for t in tools/smoke_*.js; do node $t; done
```
`tools/**` je v `firebase.json` v `ignore` → nikdy se nenasadí.
⚠️ Doplnit do `KNOWN` v `check_tdz.js`: `getComputedStyle`, `File`, `Response`,
`Request`, `self` — jinak hlásí ~55 falešných chyb (TODO-222).

### Milanova rozhodnutí z S19
- Popisek částky u transakce = **měna peněženky**, ne základní měna
- Měsíční review zůstává **zdarma** pro všechny tarify
- Osa života se **neořezává** — mění se hustota, ne rozsah
- Denní doba u vzorců se **nesleduje** (ADR-104)
- Portfolio ceny (TODO-201) odloženo


---

## Doplněno po hloubkové analýze (v10.03, 2026-08-24)

**Verze v10.03**, 38 modulů, **17 nástrojů** v `tools/`.
Nové SKILL 31–33, ADR-109 až ADR-115, FIX-262 až FIX-271.

### Tři poučení, která stojí za zapamatování

**Absence dat není informace (SKILL 31).** `debts.length === 0` neznamená „nemá dluh",
`!snap.exists()` neznamená „smazáno" ani „nový uživatel". Tři různé chyby S19
(skóre, FIX-264, FIX-265) měly tentýž kořen.

**Odhady se nesčítají (SKILL 32).** Detektor sčítal dvanáct koeficientů, které se
navzájem překrývaly, a vyšlo mu 110 % z útraty, kterou uživatel má.

**Falešná shoda je horší než žádná (SKILL 33).** Rozdělíš-li, co patří k sobě,
přijdeš o data. Sloučíš-li, co k sobě nepatří, vyrobíš dezinformaci.

### Před nasazením
```bash
node tools/check_tdz.js js/*.js
for t in tools/smoke_*.js; do node $t; done
```
⚠️ **`worker.js` se nasazuje zvlášť do Cloudflare** — od v9.97 přijímá `/cnb?date=`.

### Bezpečnostní připomínka
Ani v „špatném příkladu" v dokumentaci nepiš klíč, který vypadá jako pravý.
GitHub Secret Scanning kvůli tomu v S19 zablokoval push.

---

## Stav po Session 21 (v10.50)

**41 JS modulů** (nové `js/ucet.js` a `js/vyplatnice.js`), **29 nástrojů** v `tools/`.

Poslední verze session: **v10.59**.

### Nasazení – tři vrstvy
1. `database_rules.json` → **Firebase Console** (VŽDY první)
2. `worker.js` → **Cloudflare Dashboard**
3. zbytek → GitHub

V S21 se pravidla měnila **čtyřikrát**: v10.36 (pozvánkové tokeny),
v10.40 (fáze 2 – partneři už nečtou `/data`), v10.41 (uzel `households`),
v10.51 (uzel `deletedAccounts`). Worker se měnil dvakrát: v10.30 (idempotence
Stripe webhooku) a v10.51 (endpoint `/cancel-subscription`).

⚠️ `database_rules.json` je **JSONC**. Komentáře smí být jen řádkové (`//`).
Klíč `"//": "text"` Firebase chápe jako název uzlu a spadne na
`Syntax error … Expected '{'`.

### Před nasazením
```bash
node tools/check_tdz.js js/*.js      # 4 pre-existující nálezy (firebase.js = ESM)
for t in tools/smoke_*.js; do node $t; done
```

`check_tdz.js` v S21 zachytil `logout NENI NIKDE DEKLAROVANE` (správně `signOut`)
uvnitř funkce mazání účtu — `node --check` by to pustil a projevilo by se to až
po nevratném smazání dat.

### Co se v S21 opakovaně ukázalo

- **Testy potvrzovaly vady jako správné chování** – třikrát. Viz SKILL 34.
- **Testy kontrolovaly tvar kódu místo chování** – FIX-310 šel do produkce
  s „zeleným" testem. Viz SKILL 35.
- **Refaktor rozdělující funkce shodí extrakci v testech** – čtyřikrát,
  pokaždé až runtime. Viz SKILL 36.
- **Když je test červený, první otázka je „nemýlím se v testu?"** – u rodinných
  souhrnů byl kód v pořádku a špatně jsem četl testovací data.

### Výplatnice – co si pamatovat

Model je ověřený na 19 skutečných páskách. Tři věci, které nejsou zřejmé:
- páska pracuje se **dvěma hodinovými sazbami** – tarifní (`tarif ÷ fond`) pro
  základ a přesčas, průměrný výdělek (PPÚ) pro **všechny příplatky**
- **pojistné se zaokrouhluje nahoru**, základ daně nahoru na celé stovky
- **PENZ a DPS jsou průchozí** a ruší se; do součtů nepatří ani jednou

Chybějící řádek na pásce **neznamená nulu** (ADR-129). Do porovnání prémií
smí jen **pravidelné** – jednorázové odměny posunou průměr o tisíce a detektor
pak potvrdí přesun, který se nestal (SKILL 42).

### Sdílení – co si pamatovat

`users/{X}/partners` znamená **„kdo smí číst X"**, ne „koho X čte". Ty dvě
interpretace se shodnou jen v symetrickém případě, což je důvod, proč sdílení
chvíli fungovalo a chvíli ne (FIX-308, FIX-311).

Nevratná akce musí uklidit i `shared`, `backups` a komunitní záznamy — jinak
data zmizí jen vlastníkovi (FIX-324, SKILL 41).

### Bezpečnostní připomínka
Ani v „špatném příkladu" v dokumentaci nepiš klíč, který vypadá jako pravý.
GitHub Secret Scanning kvůli tomu v S19 zablokoval push.

---

# Session 22 (2026-09-12 až 2026-09-16) · v10.59 → v10.82

## Co se změnilo v jádře
- **42 modulů** (přibyl `poznamky.js` – deníkové poznámky k výdajům)
- **Skóre i Obraz mají konfiguraci v datech** – `_SCORING_V2` a `_OBRAZ_V1`
  v `helpers.js`. Váhy a kotvy se ladí v admin simulátoru, ne v kódu.
- ⚠️ **`_SCORING` (stará) zůstává** – čte ji Dluhový stres index a části
  Obrazu. Nemazat (`decisions.md` ADR-149).
- **Jedna účtenka = jedna transakce** (dřív se dělila po kategoriích).
  Kategorie žijí na položkách v `receiptItems`.

## Nová pravidla pro práci
- **Bump verze se musí OVĚŘIT**, ne jen provést. `CACHE_NAME` v `sw.js` uvízl
  na v10.66 po třinácti verzích, protože náhrada měla v kotvě datum a tiše
  přestala fungovat. Viz `VERSIONING.md`.
- **Testy jsou nástroj session, ne Milanův postup.** Milan je nespouští.
  Mají cenu uvnitř session; posílat je k nasazení jako „pojistku" nemá smysl
  (`CLAUDE_SKILLS.md` SKILL 48).
- **MD-Diff se už nepoužívá** – living docs aktualizuje Claude přímo,
  připojením sekce na konec souboru. Nikdy nepřepisovat.

## Stav k nasazení
24 verzí ověřených jen v testovacím prostředí. Kompletní průchod načisto je
TODO-263 s prioritou P1.

Pořadí nasazení: `database_rules.json` → Firebase · `worker.js` → Cloudflare ·
zbytek → GitHub. ⚠️ Nový soubor `poznamky.js`.

---

# Session 23 (2026-09-25) · v10.82 → v11.04

## Co se změnilo v jádře
- **Jednotná normalizace názvů položek** – `normName()` / `normQty()` / `normKey()` v `helpers.js`
  (přepojeno 9 míst, starý klíč se kvůli zpětné kompatibilitě dál čte).
- **Jedna zobrazovaná škála skóre** – `scoreZobrazeni(sc)` v `premium.js` (Dashboard i report).
  Výpočet `computeFinancialScore` beze změny (`decisions.md` ADR-153).
- **Peníze se zapisují jedinou cestou – transakcí** (ADR-158); vlastní položky Příštího měsíce
  už nevznikají.
- **Archiv dokladů v Cloudflare R2** (bucket `ff-uctenky`, EU), v RTDB jen `photoKey` (ADR-156, 157).
- **Play režim** – `isPlayApp()`, příznak v `sessionStorage`, ne `localStorage` (SKILL 61).
- **Hosting bez catch-all rewrite** – chybějící soubor vrací skutečnou 404 (`404.html`, SKILL 60).

## Nová pravidla pro práci
Viz sekce „Pravidla pro AI asistenta" výše (cesta v appce, bump jen změněných souborů,
`check_tdz.js` před nasazením) a `CLAUDE_SKILLS.md` SKILL 50–62.

## Nasazuje se zvlášť
- `worker.js` → Cloudflare (proměnné `ARCHIV` = R2 binding, `CSU_VYBER_URL` volitelná, `RESEND_API_KEY`).
  Samotné nasazení workeru nezvyšuje verzi appky (`VERSIONING.md`, Session 23).
- `firebase.json` (rewrites, ignore, hlavičky) a nové soubory `icons/`, `.well-known/assetlinks.json`,
  `404.html`, `ean.html` – podrobně `architecture.md`, Session 23.

## Otevřené P1
TODO-301 (druhý otisk do `assetlinks.json` po nahrání do Play) · TODO-312 (Mapa položek – osobní vrstva F3).

---

# Session 24 (2026-09-26 až 2026-10-03) · v11.04 → v11.26

## Co se změnilo v jádře
- **47 modulů** – nové `ean-sken.js`, `taxonomie.js`, `vozidla.js`, `meridla.js`, `coicop-ai.js` (+ `data/taxonomie.json`).
- **Menu Měřidla** (Vozidla a tankování, Energie a voda).
- **Vlastní uzly mimo `users/{uid}/data`** – při přidání dalšího vždy doplnit mazání a zálohu (SKILL 65).

## Nová pravidla pro práci
- **Výstupy v `/mnt/user-data/outputs/` během session NEMAZAT** – Milan nasazuje i několik verzí najednou (SKILL 69).
  Soubory posílat jednotlivě, ne v zipu.
- **MD soubory se aktualizují jen jednou, na konci session** (připojit sekci, nikdy nepřepisovat).
- CRLF soubory (`settings.js` aj.) brát z Projektu a zachovat konce řádků (SKILL 63).

## Nasazuje se zvlášť
- `database.rules.json` → Firebase (nové `community/eanProdukty` admin zápis, `eanNavrhyNazvu`, `coicopNavrhy`).
- `worker.js` → Cloudflare (v11.24: `/ean` s AI a fotkami, `/coicop`, limity Free).

## Otevřené P1/P2
TODO-301 (otisk Play) · TODO-316 (MD na GitHub) · TODO-317 (report PDF F2) · TODO-322 (vyzkoušet v11.15–v11.26).

---

# Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61

## Co se změnilo v jádře
- **Synchronizace (v11.52)** je teď vrstva v `app.js` (blok „S25 (v11.52) – AUDIT“, ADR-195 až ADR-198):
  - ozvěna vlastního zápisu = nic
  - čistá změna se sloučí na místě
  - změna, která ještě neodešla, se sloučí tří-cestně (základ / tady / jinde)
  - offline se zapisují jen transakce
  - účtenky mají stálé id
- **Před každou změnou, která sahá na `S.*` mimo `save()`**, platí:
  - objekt hledat podle id, ne podle pozice
  - nedržet si odkaz na objekt přes `await` (synchronizace ho mohla nahradit)
  - nové pole dat registrovat v `_DW_META` a na všech místech v `app.js`
- **Rozpracovaná práce:** nová obrazovka s formulářem nebo editorem označit `data-rozprac` nebo nastavit `_ffRozprac.formular`. Překreslení ze synchronizace volat přes `ffRenderBezpecne`.
- **Dlouhá akce** (AI, upload) běží přes čekací okno `ffCekaniStart / Krok / Konec`. Zámek proti dvojímu spuštění musí být synchronní.
- **Nové moduly:** `statistika-polozek.js`, `ceny-kraje.js`. Data: `coicop2018.json`.

## Nová pravidla pro práci (S25)
- **Opakuje-li se stejný druh chyby, nehledat další projev, ale společnou příčinu** (SKILL 71). Milan: „Toto se musí odhalit a napravit.“
- **U kritických změn negativní kontrola + nezávislá revize** (SKILL 72, 73). Nový test musí na starém kódu selhat. Revizi dělá agent, který kód nepsal.
- **Na kartě nikdy nepřebírat hodnotu mezi významově různými poli** (zkratka z účtenky ≠ název z obalu, SKILL 76).
- **Každou upravenou kartu ověřit v Chromiu na šířce telefonu** a uvést přesnou cestu v appce (SKILL 77).
- **Staré TODO vysvětlovat z `todo.md`, ne z paměti** (SKILL 78).
- **Jeden bump na odpověď.** Výstupy nemazat, soubory posílat jednotlivě s původními názvy.
- **Ceny od ostatních lidí** jen jako souhrny, zobrazené od 3 lidí, nikdy lékárna a zdraví (ADR-189).

## Nasazuje se zvlášť
- `database.rules.json` → Firebase (v11.39: `community/ceny`).
- `worker.js` → Cloudflare (v11.57). Nové jsou `/ceny` a `/report-ai`, `/ean` má navíc `ziviny`, `odebrat` a fotku `popisek`. Proměnné `CF_ACCOUNT_ID`, `CF_BR_TOKEN` (od v11.28).

## Otevřené P1/P2
TODO-332 (vyzkoušet v11.31–v11.57) · TODO-323 (ikony) · TODO-328 (zkrácení MD) · TODO-330 (`FIREBASE_SERVICE_ACCOUNT`) ·
TODO-331 (Google Play) · TODO-316 (MD na GitHub).

## Dodatek v11.58–v11.60 (2026-10-09 večer) **(Session 25)**

- **Nový modul `js/ikony.js`.** Ikony v UI přes `ffIkona` / `ffIkonaTax`, ne emoji. Vždy se zálohou pro případ, že modul chybí. Novou ikonu přidáš řádkem v `FF_IKONY` (+ `FF_IKONY_PODKAT`).
- **Karta výrobku má pevný seznam políček** (ADR-204). Nové políčko musí dostat hodnotu, nebo „----“, a možnost doplnění, s kódem i bez. Osobní údaje patří do `S.uiCfg.karty`.
- **Řádky s čísly** mají vyhrazený sloupec i tam, kde hodnota chybí (SKILL 81).
- **Neměřená hodnota není 0** (SKILL 82, ADR-205).
- **Rozhodnuto Milanem:** admin schvaluje jen novou kartu a změnu názvu (ADR-206). Jednotná karta všude = TODO-333.

## Dodatek v11.61 (2026-10-10) **(Session 25)**

- **Stav v11.61:** obnova karty výrobku z Open Food Facts jen doplňuje (`eanSlouc`, ADR-207). Nikdy nevracet přestavbu záznamu ani `EAN_ZACHOVAT`.
- Kartu výrobku otevírat odkudkoli přes `mapaKartaEan(ean)`. Indexy karty číst přes `_mapaZ(i)`, ne `_mapaUziv[i]`.

---

# Session 26 (2026-10-10 až 2026-10-16) · v11.62 → v11.83

## Stav
- **Verze v11.83**, 48 JS modulů, 161 sad `tools/smoke_*` + `smoke.js` (vše prochází). Worker beze změny (v11.61), pravidla DB v11.68.
- **Na GitHubu je v11.61** – 22 commitů čeká na PAT (TODO-343). Při pushi smazat z repa `vyplatnice-import.json` (skutečné výplatnice, repo čitelné anonymně) – po souhlasu Milana.
- Přehled session: `doc/Summary_s26.md`.

## Co se změnilo v jádře
- **Výplatnice je velký modul** (`vyplatnice.js`): složky `pevna / priplatky / prescas / premie / odmeny / jine` přes `_vyplSlozka` (šablona `slozka`, fallback podle klíče), `vyplDopocet` vrací i `odvody`, `slevy`, `pripocty`. Grafy přes `_vyplSloupce`, `_vyplCary`, `_vyplKombi` (dvě osy). Stav filtrů v `localStorage` `ffVyplStav`. Roční zúčtování `vyplRocniZuctovani`, parametry `VYPL_RZ_PARAM` (nový rok = nový řádek).
- **Kalendář:** `_workHodiny` vrací i `planH`, `otNetH`, `parH`, `nemocH`, `otGrossH`; `otH` je od v11.79 BEZ přestávky. Odhad výplaty z pásky `vyplOdhadMesice(y, m)`. Simulace `window._workSim` (jen paměť).
- **Karta výrobku:** `MK_POLE_OFF`, Nutri-Score needitovatelný, admin zápis do `community/eanProdukty` (název, `kdy: 0`).

## Pravidla pro práci (S26)
- **Odhad z dat ověřit zpětně na skutečných datech** (SKILL 86) a „opraveno“ hlásit jen s testem (SKILL 87).
- **Tlačítka v seznamu nesou klíč, ne pozici** (SKILL 89).
- **V UI nikdy jméno konkrétního uživatele** (SKILL 91).
- **Mzdové / právní pojmy ověřit u Milana** (SKILL 92). Jeden měsíc = jedna výplata (ADR-217).
- **Grafy:** barvy ověřit validátorem (dataviz skill, tmavé pozadí), osa, mřížka, průměr, výpis klepnutím (funguje na mobilu), tabulka pod grafem.
- **Lokální server pro Playwright** spouštět přímo (`python3 -m http.server 8765 &`) – `pgrep` hlásí zbytky a server pak neběží.

## Nasazuje se zvlášť
- `database.rules.json` → Firebase (v11.68). Worker se v S26 neměnil.

## Otevřené P1/P2
TODO-343 (push, pravidla, výplatnice z repa) · TODO-344 (vyzkoušet) · TODO-345 (predikce výplaty) · TODO-346 (kontrola pásky proti kalendáři) · TODO-342 (C-lite).

## Dodatek Session 26 (2026-10-17)
- **Doručování (Milan):** posílat jen soubory změněné v dané verzi, ne kompletní sady.

---

# Session 26 · pokračování (2026-10-16 až 2026-10-18) · v11.84 → v11.89

## Stav
- **Verze v11.89**, **49 JS modulů** (nový `inbox.js`), 166 sad `tools/smoke_*` + `smoke.js` (vše prochází). Worker beze změny (v11.61).
- **Pravidla DB v11.89** (`users/$uid/inbox`, `inboxPairing`, `inboxLinks`) – Milan nasadil 18. 10.
- **GitHub `dev`:** kód v11.62–v11.89 nahrál Milan vlastními commity; dokumentaci Session 26 doplnil Claude. Lokální historie Claude se od GitHubu liší jen v commitech – obsah kódu je shodný (ověřeno `git diff`).
- `vyplatnice-import.json` (skutečné výplatnice) je v repu pořád – smazat jen se souhlasem Milana.
- Přehled: `doc/Summary_s26.md` (část „Pokračování“). Plán další session: `doc/PLAN-SESSION-27.md`.

## Co se změnilo v jádře
- **Měřidla** (`meridla.js`): panely v kartě (`_merPanel`, `merOtevri`), rozepsané hodnoty `data-mer` přežijí překreslení, VT/NT jen u elektřiny, `obdobiOd`, odhad podle loňska (`_merOdhadovac`, `merSezonniFaktor`), hromadný zápis odečtů (`merParseOdecty`), záloha jako šablona (`merZalohaSablona`).
- **Transakce:** štítky filtrů (`_txFiltryUkaz`), úprava neztratí tankování (`saveTx` v `debts.js`), klepnutí na vybranou kategorii nemaže podkategorii.
- **Duplicity:** pravidlo `polozka` (`dupParyPolozka`).
- **Vozidla:** `tankZUctenky`, `tank.kc`, karta „Účtenky z benzínky → tankování“.
- **Výplatnice:** stránky `vyplStranka('prehled'|'mega')`, řazení `razeni`, `kum`, otázky `dovolenaZbyva`, `serazeni`; kalendář `workDovolenaZbyva`.
- **Účtenky:** návrh prohození dne a měsíce (`rcptDatumProhozene`).
- **Inbox:** `inbox.js` (pozastaveno, ADR-231).

## Pravidla pro práci (doplněk)
- **Posílat jen soubory změněné v dané verzi** (Milan).
- **Funkce, kterou uživatel potřebuje při úkonu, patří do úkonu, ne do nastavení** (SKILL 94). **Skrytý stav musí být vidět** (SKILL 95). **Úprava nesmí tiše mazat připojená data** (SKILL 96).
- **Před stavbou nového projektu / appky zkontrolovat Projekt a paměť** – souběžná session mohla rozhodnout jinak (SKILL 97).
- Nativní appka má vlastní repo a pravidla (`financeflow-native`, session N1/N2…); web je pro ni jen mapa obrazovek a výpočtů.

## Otevřené P1
TODO-356 (🧮 Kalkulačky) · TODO-357 (Inbox vs. n0.2) · TODO-345 (predikce výplaty do Příštího měsíce) · TODO-346 (kontrola pásky proti kalendáři) · TODO-350 (měřidla – historie z innogy).

---

# Session 27 (2026-10-19 až 2026-10-24) · v11.90 → v12.10

## Stav
- **Verze v12.10**, **52 JS modulů** (nové `kalkulacky.js`, `dotazy.js`, `obchody.js`), 186 sad `tools/smoke_*` + `smoke.js` (vše prochází). Worker beze změny (v11.61), pravidla DB beze změny (v11.89).
- **GitHub:** ze session se NEpushuje – repo není v session připojené a Milan připojení odmítl („Push byla moje mýlka“). Milan nahrává sám přes GitHub Desktop z `/mnt/user-data/outputs/vX.YY/`. Lokálně 24 commitů v11.90–v12.10.
- Přehled: `doc/Summary_s27.md`. Plán: `doc/PLAN-SESSION-28.md`.

## Co se změnilo v jádře
- **Čistý majetek, rezerva i dluhy ke dni** (`computeNetWorth(D, den)`, `_s3Rezerva`, historie dluhu ze `zmeny` a `zbyvaKeDni`) – ADR-233, 234, 239.
- **Mapa položek:** karta podle kódu (FIX-485), zkratka s víc druhy (`S.uiCfg.eanDruhy`), oprava názvu přímo v kartě, předělané přeřazení starých účtenek.
- **Zařazení:** pasti a víceslovné názvy v `data/taxonomie.json` 1.3 (ADR-245). COICOP se nikdy nepíše ručně.
- **Katalog nákupního seznamu:** jeden klíč `nakupNormKey` (ADR-247).

## Pravidla pro práci (S27)
- **Neměnit, co nebylo zadáno** (SKILL 98). Vedlejší nápady jen nabídnout.
- **Návrh nejdřív jednoduchý a ruční** (SKILL 103). Milanova pravidla pro zařazení: žádné podmínky, štítek do zařazení netahat, pasti zapisovat do dat + test (SKILL 102).
- **Všechny zapisovače uzlu se stejným klíčem** (SKILL 99), **popisek jednotky z čitatele a jmenovatele** (SKILL 100).
- **Data soubory mají vlastní `?v=`** (`TAX_URL` v `taxonomie.js`, `product-groups.json` v `product-db.js`) – při změně dat zvýšit, jinak se nová data nestáhnou.
- **Výstupy každé verze do vlastní složky** `/mnt/user-data/outputs/vX.YY/` (jen změněné soubory, i `data/`), posílat jednotlivě.
- `signing.keystore` a `signing-key-info.txt` (Google Play) **nikdy do repa**.

## Nasazuje se zvlášť
- Nic – worker ani pravidla se v S27 neměnily. U v12.09 nahrát i `data/taxonomie.json` a `data/product-groups.json`.

## Otevřené P1
TODO-365 (vyzkoušet v11.90–v12.10 na skutečných datech) · TODO-363 (Google Play – příští balík, hlavní panel) · TODO-364 (`legal.html` provozovatel).

## Session 27 · dodatek v12.11–v12.12 (2026-10-25 až 2026-10-26)
- **Verze v12.12**, 52 JS modulů, 189 sad `tools/smoke_*` + `smoke.js` (vše prochází). Worker ani pravidla DB beze změny. Lokálně 28 commitů (poslední = dokumentace), Milan nahrává přes GitHub Desktop.
- **Analýza účtenek počítá od vybraného měsíce** (ADR-248) – nové karty tam stavět stejně: období končí `S.curMonth/S.curYear`, nebo přepínač / popisek „celá historie“ (SKILL 107).
- **Canvas:** bublinu nad hotovým grafem kreslit se `setTransform(dpr,…)`, testovat i s `device_scale_factor=3` (SKILL 106).
- **Mapa položek:** klíč karty může přesměrovat `S.uiCfg.spojeni` (ADR-249) – kdo seskupuje položky podle názvu, má použít `mapaSpojeniKam`.
- **Report:** s obchody 5 stran (ADR-250); čísla stran brát z `rd._stran`, ne natvrdo.


---

# Session 28 (2026-10-26 až 2026-11-06) · v12.13 → v12.38 **(Session 28)**

## Stav
- **Verze v12.38**, **52 JS modulů**, 217 sad `tools/smoke_*` + `smoke.js` (vše prochází, i `check_tdz`). Celá sada se spouští v ploché složce (testy čtou soubory vedle sebe).
- **Worker v12.38** (komunita na spotřební jednotku, `/inflace` s průměrnou roční mírou a `?obnovit=1`, název položky doslova + `fullName`, čítač AI v `aiUsage/{uid}`) – Milan nasadil.
- **Pravidla DB v12.26** (zápis sdílených uzlů jen na úrovni položky, bez mazání; `itemTagVotes`; `aiUsage` zapisuje jen worker). Test pravidel `tools/test_pravidla_firebase.js` (117 případů, simulátor targaryen) – spustit před každým nasazením pravidel.
- **DataStat ČSÚ:** vlastní výběr (`CSU_VYBER_URL`) má „Vždy zobrazit položky za posledních **24** období“ (meziroční index) → `/inflace` vrací `mesicuVeVyberu: 24`, `prumerMesicu: 13` (ověřil Milan 6. 11.).
- **GitHub `dev`:** Milan nahrává sám přes GitHub Desktop z `/mnt/user-data/outputs/vX.YY/` (každá verze vlastní složka, jen změněné soubory, posílat jednotlivě – **žádné zipy**). Claude **nepushuje**. Kód v12.38 na GitHubu = lokální (ověřeno `git diff`), chyběly jen testy `smoke_dluh_jistina.js`, `smoke_dnes_mistni.js` a nový `smoke_inbox.js` (posláno s dokumentací).
- `vyplatnice-import.json` a `doc/todo(6).md` jsou z GitHubu smazané (Milan).
- Přehled: `doc/Summary_s28.md`. Plán: `doc/PLAN-SESSION-29.md`. Audit výpočtů: Projekt `claude/AUDIT-vypocty-S28.md` (stav oprav doplněn).

## Co se změnilo v jádře
- **Účtenka ↔ transakce:** pevná vazba `receiptAddedAt` = `receipt.addedAt`; `syncReceiptToTransactions(r, stare)` přenese datum, obchod, název, položky, částku a vrací počet (0 = editor varuje). `rcptOpravVazby` opraví už rozpojené dvojice. Transakce z účtenky se upravuje **jen v editoru účtenky** (`rcptJeTxUctenky`, `openReceiptForTx` – i ✎ na počítači).
- **Rozdělení transakce účtenky podle kategorií položek** (`rcptRozdelTx`, `rcptRozdelVse`, ADR-265): rodič `splitParent + rcptSplit` (částka, peněženka, vazba, tankování), části `rcptCast` (kategorie + podkategorie + položky s `ri`), id částí `rodič.id + 'c' + hash(skupiny)`. Běží při každém `save()` a po spuštění, idempotentně; části bez rodiče se smažou. Ruční ✂️ rozdělení se nemění.
- **Dnešní datum:** `ffDnes()` / `ffDatum()` v `helpers.js` – nikdy `new Date().toISOString().slice(0,10)` (hlídá `smoke_dnes_mistni.js`; přípustný jen záložní tvar `typeof ffDnes === 'function' ? ffDnes() : …`).
- **Dluhy:** Zbývá se nedekrementuje, ale dopočítá z kotvy `zbyvaKeDni` a navázaných splátek (`debtPrepocitej(Vse)`, úrok měsíčně = zůstatek × sazba / 12). `debtMesicniSplatka`, `debtRPSN` (RPSN s poplatky podle smlouvy).
- **Základ příjmu a limity:** `computeBaseIncome(D, mes, rok)` (bez vyrovnání, rodičů splitů a přesunů), `catVahaPrijmu`, `catLimitVydaju` – jeden limit pro celou appku.
- **Predikce:** `getHistAvg` = posledních 12 **dokončených** měsíců, dělí se sledovanými měsíci od prvního výdaje v kategorii; `opts.vynechat` (Příští měsíc vynechá čtvrtletní / roční šablony).
- **Šablony:** `s.prvni` (první splatnost, `ffKotvaVyskyty`), `s.rozpis` (rozpis záloh, `sablonaCastka(s, den)`), zápis v den splatnosti, `merZalAuto` 0/2/1.
- **Měsíční report** používá `budouciGetOccurrences` + `sablonaCastka` jako Příští měsíc.

## Pravidla pro práci (S28)
- **Soubory posílat jednotlivě**, každá verze do `/mnt/user-data/outputs/vX.YY/`, nikdy zip (Milan).
- **U každé změny uvést cestu v appce** (obrazovka → karta).
- **Co v odpovědi slíbím, patří do seznamu úkolů** – bod 11 auditu jsem slíbil a vynechal (SKILL 113).
- **Srovnávat jen stejné veličiny** (SKILL 108), **AI nesmí přepsat údaj, podle kterého se páruje** (SKILL 109), **stejné id / stejné jméno funkce = tichá kolize** (SKILL 110).
- **Odvozená data s deterministickým id a idempotentním přepočtem** (SKILL 111), **odpověď s Cache-Control drží prohlížeč** (SKILL 112).
- Milan je neprogramátor: chyby říkat přímo, vlastní chyby přiznat i zpětně (inflace v S23 byla moje).

## Nasazuje se zvlášť
- Worker v12.38 (nasazeno). Pravidla v12.26 (nasazeno). Nic dalšího nečeká.

## Otevřené P1
TODO-374 (editor účtenky – varianta B, návrh čeká na Milana) · TODO-377 (pokračování auditu: inflace z účtenek, Vozidla, AI texty, Komunita) · TODO-375 (zkratka vs. název položky, vybledlá účtenka).


---

## Session 28 · dodatek v12.39–v12.42 (2026-11-07 až 2026-11-08) **(Session 28)**
- **Verze v12.42**, 52 JS modulů, 222 sad `tools/smoke_*` (vše prochází, i `check_tdz`). Worker ani pravidla DB se neměnily (worker v12.38, pravidla v12.26).
- **Nový editor účtenky** (ADR-274): `it.name` = doslova z účtenky (páruje se podle něj, nepřepisovat AI ani zobrazovaným názvem), vlastní název `it.nazev`, návrh AI `it.nazevAI`; modré tagy `it.tagy` / `tagyNakup`, poznámky `it.poznamka` / `poznamkaNakup`. Tagy transakce číst přes `parseTxTags` / `txVsechnyTagy`, hledání přes `txHledanyText`.
- **Datum účtenky je pravda** (ADR-272), **cizí měna kurzem ČNB dne** i z Doručených (ADR-273).
- **Rozdělená platba:** úprava rodiče jde do částí (`splitSyncDeti`), úprava rozdělení `openSplitModal` nad existujícími částmi.
- Před změnou „neodečítá se / nepočítá se“ nejdřív nasimulovat uživatelova data (SKILL 119).
- Plán další session: `doc/PLAN-SESSION-29.md` (sekce 5–6).

---

# Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69 **(Session 29)**

## Stav
- **Verze v12.69**, 58 JS modulů, 246 sad `tools/smoke_*` + `smoke.js` + `check_tdz` + test pravidel (154 případů) – vše prochází.
- Worker **v12.63** (nasazeno: `/nutri`, `/nutri-mapa`, `/nutri-upresni`, `/redeem-points`), pravidla DB **v12.61** (nasazeno), `firebase.json` s `microphone=(self)`.
- Shrnutí `doc/Summary_s29.md`, plán `doc/PLAN-SESSION-30.md`, úkoly `doc/todo.md` → „Dodatek Session 29“.

## Co se změnilo v jádře
- `radarPrijemMesice` = jeden příjem pro celý Finanční radar (karta, volně utratit, projekce, graf); `radarPaydayInfo` s ⭐ hlavním zdrojem a čekáním 6 dní.
- `lineAmt` (receipts.js) = cena × počet − sleva i bez `lineTotal`; všude stejný výpočet (s pojistkou `typeof lineAmt`).
- Deník (`denik-kniha.js`): desky s PINem, záložky, listování za prstem, dvoustrana na PC (`_knihaDvoj`, `knihaLevaStrana`, stránka 0 = obsah). Listy `mesic, tyden, utraty, cisla, ukoly, dluhy, barvy, obalky, konec, kronika`; části z `renderDenik`: `mesic, cisla, kronika, vydaje, hodnoceni`.
- Kalkulačky: dlaždice `_kalkDlazdice`, chytré karty přes `KALK_EXTRA` (`zdrazeni`, `mzda`) z `chytre.js`.
- NutriDatabáze jen v R2 (licence) – nikdy do repa ani na web; citace „Na základě dat z NutriDatabaze.cz, verze 11.26, ÚZEI, Praha“.

## Pravidla pro práci (S29)
- Milan čte na telefonu: odpověď krátce, nejdřív výsledek, u každé změny cesta v appce.
- Soubory do `/mnt/user-data/outputs/vX.YY/` rozbalené, poslat jednotlivě.
- Soukromý hook: na `js/admin.js`, `doc/CLAUDE.md` a části `worker.js` nejde Bash – Read s offsetem + Edit, kopírovat samostatným `cp`. Neobcházet.
- Staré testy vyřezávají jednu funkci → nové volání jiné funkce chránit `typeof X === 'function'`.
- Každý nový smoke test s negativní kontrolou na předchozí verzi.
- Chromium: `/home/claude/pw/harness.js`, před spuštěním `pkill -9 -f chrome`, schovat `#ffUpdateBanner`, telefon 390 px i PC 1350 px.

---

# Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav) **(Session 30)**

## Stav
- **Verze v12.88**, **59 JS modulů** (nový `vyziva.js`), 263 sad `tools/smoke_*` + `check_tdz` – **všechny prochází**. Spouštět `bash tools/spust_testy.sh` (plochá složka; z repa padá 34 sad na ENOENT – to není chyba kódu, SKILL 138).
- Worker **v12.86** (kJ, palmový olej, složky, kv 3) – **čeká na nasazení** (TODO-408). Pravidla DB beze změny (v12.61).
- Shrnutí `doc/Summary_s30.md`, plán `doc/PLAN-SESSION-30.md` (hotové ✅), Výživa `doc/PLAN-VYZIVA.md`, úkoly `doc/todo.md` → „Session 30“ (TODO-400–408).
- Design: `doc/design/`, podklady ze sessions `doc/materialy/` (obojí mimo hosting, v12.73).

## Co se změnilo v jádře
- **Predikce** (`getHistAvg`): pevná / pravidelná / občasná, kategorie = součet podkategorií, cache na vykreslení (ADR-297).
- **Obchody:** aliasy `S.uiCfg.obchodAliasy` v `normalizeStoreName` (ADR-295); EAN klíče přes `normalizeStoreName(x, true)` + `eanObchodySestry`.
- **Paměť položky = jen kategorie** (ADR-296).
- **🥗 Výživa** (`vyziva.js`): jeden výpočet `dnaZivinyData` pro měsíc i účtenku; jídlo = COICOP 01 + 02.1; `dnaMnozstviInfo` (obvyklá váha, vejce); `nutriKodBezTabulky` jen čerstvé jednodruhové; `mapaBezZivin` vrací true / 'auto' / false (ADR-298–300).
- **Kotva při změně měsíce** `ffKotva*` v `changeMonth` (všechny stránky).

## Pravidla pro práci (S30)
- Viz `CLAUDE_SKILLS.md` SKILL 130–137 (zdvojené uvozovky po hromadné náhradě, `\b` a diakritika, procenta z malé základny, bar = čerpání, sticky ve všech řádcích, obecná hodnota jen u obecného výrobku, nesdvojovat dotazy na worker, soukromý hook).
- Text dokumentace psát přes Write do souboru a připojovat skriptem – Bash příkaz, který jmenuje soubor workeru, hook odmítne.

---

# Session 30 · dokončení (2026-12-01 až 2026-12-04) · v12.88 → v12.95 **(Session 30)**

## Stav
- **Verze v12.95**, **60 JS modulů** (nový `i18n.js`), **270 sad** `tools/smoke_*` + `check_tdz` – všechny prochází (`bash tools/spust_testy.sh`).
- Worker **v12.86** – ⚠️ čeká na nasazení (TODO-408). Pravidla DB **v12.92** (`leads` jen čtení) – ⚠️ nasadit. `lepsi-uver.html` smazat i na GitHubu.
- Shrnutí `doc/Summary_s30.md` (Dodatek v12.89 → v12.95), plán `doc/PLAN-SESSION-31.md`, úkoly `doc/todo.md` → „Session 30 · dokončení“ (TODO-409–416). Google Play: `doc/google-play.md` sekce 14, listing `doc/google-play-listing.md`.

## Co se změnilo v jádře
- **`i18n.js`** – angličtina jako kostra (slovník, MutationObserver jen u `en`), slovenština zrušena (ADR-305).
- **Do výplaty** (`projects.js`): `radarOdlozeno`, `radarPrenosSchodku`; Volné = příjem − utraceno − známé platby − odloženo + schodek; stav až po projekci (ADR-307).
- **Podezřelé** (`duplicates.js`): `podobna`, `dupSemafor`, `dupPodkatUprava` (ADR-308).
- **Peněženky a karty** (`premium.js`): typ `benefit`; `t.dalsiPlatby` + `txPodilPenezenky` – každý výpočet zůstatku peněženky jde přes podíl (ADR-309); kreditka `limit`, `poplatekPct`, `splatnostDni`, `kartaStav` (FIFO), `kartaPoplatekTx` (`poplatekK`), `kartySplatkyBudouci` v `budouciGetAll` (ADR-310).
- **👶 Spoření pro děti** = výdaj s podkategorií „Dětské spoření (– jméno)“, `detiSporeni` v `assets.js`, mimo vlastní majetek (ADR-311).
- **Šablony:** `txOpakSablona` i pro `transfer` (ADR-312).

## Pravidla pro práci (doplněk)
- SKILL 139–142: komentář nesmí obsahovat text, který test zakazuje; nová závislost jádrové funkce = doplnit helpery do starých testů; hlavičky souborů přesnou náhradou; „volné peníze“ ověřit proti zůstatku peněženek.
- Repo je veřejné: v dokumentaci ani testech žádné skutečné částky z Milanových účtů; review účet Google Play jen s vymyšlenými daty.

---

# Session 30 · pokračování (2026-12-05 až 2026-12-09) · v12.96 → v13.06 **(Session 30)**

## Stav
- **Verze v13.06**, 60 JS modulů, **282 sad** `tools/smoke_*` + test pravidel 154/154 – vše prochází (`bash tools/spust_testy.sh`).
- **Worker v13.02** – nasazen 2026-12-09 (měření AI u všech volání, limity, prompt cache). Pravidla DB v12.92 – ověřit nasazení. ⚠️ API kredit byl vyčerpaný – ověřit dokoupení.
- Shrnutí, tabulka nákladů API a stav auditu: `doc/Summary_s30.md` → „Session 30 · pokračování“ + Dodatky v13.05, v13.06. Session se pořád jmenuje 30 (Milan, ADR-318).
- **Plán další session (31):** `doc/PLAN-SESSION-31.md` → sekce „Aktualizace 2026-12-09“. Úkoly TODO-417–428, rozhodnutí ADR-313–318, opravy FIX-561–578.

## Co se změnilo v jádře
- **Nové logo** (`tools/logo_ikony.py` generuje ikony, og.jpg, grafiku Play).
- **AI náklady:** `aiUsagePricti` + `recordTokens` u každého volání (i `ean_foto`, `ean_ai`, `coicop`, `report_ai`, `price_alert`), `volani_<typ>`; `eanAiZkusit` (AI zařazení výrobku 1× / 30 dní); limity `ean_ai`, `coicop` (i admin); `ean_foto` Free 0; chat 5 / 40; report_ai Premium 5; seznam názvů v `system` s `cache_control`. Admin karta `aiSpotrebaMesic`, `AI_TYPY_POPIS`, měsíc z appky.
- **Audit A1–A3, A6:** `genTxId` monotónní + pojistka v `_dwTxObj`; zámek PINu `ffPinZamkni/Odemkni`, Zpět PIN nezavře; `budouciGetAll` vynechá splátku z kalendáře půjčky v měsíci se šablonou Dluh/Splátka (`sablonaDebtId`); Sentry bez e-mailu.
- Do výplaty `radarVyplatyZOkna`, kreditka podle výpisu (`kartaVypisASplatnost`), sleva na celý nákup + 1+1, nákupní seznam podle výrobku (`nakupKatalogPolozky`), kalendář `kalPrizpusob`.

## Pravidla pro práci (S30 pokračování)
- **SKILL 143: každé nové placené API volání ohlásit Milanovi (kdy, kolik tokenů, kolik Kč, limit), dát limit i adminovi, měřit tokeny; automatická volání s pojistkou proti opakování.** Do každého auditu bod „Náklady API“.
- Hook blokuje Bash i na `doc/todo.md` (obsahuje e-mail) – připisovat přes Edit.
- Audit S30 (Projekt `claude/AUDIT-celkovy-S30.md`): hotové A1–A3, A6, A10, A11, A16, A17; nedělat A8, A12 (zatím), A18; zbývá A4, A5, A9, A13, A15, A19, A21–A23 (TODO-418–424).
