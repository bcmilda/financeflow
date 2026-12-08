# FinanceFlow – Formulas & Business Logic

> **Zdrojový soubor (základ):** Claude consolidated merge Sessions 1–3 (`formulas_s4.md`)
> **Porovnávací soubor (Milanova verze):** `formulas_m1-3_2026-05-08.md` (Milan merge Sessions 1–3)
> **Procedura:** Porovnání Claude vs Milan merge → doplnění OECD průměru ČR, DSTI/DTI tabulky limitů a Completeness Score z Milanova merge, označených jako `(Merge Session 1-3)`. Žádné patche ze S6 ani S7 (formulas.md nebyl v combined patchi).
> **Datum poslední aktualizace:** 2026-05-15
>
> Konsolidovaný dokument ze **3 sessions** (`formulas.md` → `formulas-1.md` → `formulas-2.md`).
> Každý vzorec označen zdrojovou session: `**(Session N)**`.
> Konflikty mezi sessions jsou explicitně vyznačeny.
> Doplnění z Milanova merge jsou označena `**(Merge Session 1-3)**`.
> Poslední aktualizace: 2026-05-28 (Session 9 patch).
> **Doplnění Session 25** (2026-10-09): na konci souboru nová sekce „Session 25 (2026-10-05 až 2026-10-09) · v11.30 → v11.57“ včetně dodatku v11.28–v11.30. Přehled v `doc/Summary_s25.md`.
> **Doplnění Session 29** (2026-11-23): na konci souboru nová sekce „Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69“. Přehled v `doc/Summary_s29.md`, plán `doc/PLAN-SESSION-30.md`.
> **Doplnění Session 30 (průběžně)** (2026-11-28): na konci souboru sekce „Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav)“. Přehled v `doc/Summary_s30.md`.

---

## 🔴 Otevřené konflikty (TL;DR)

| # | Téma | Sessions | Status |
|---|---|---|---|
| 1 | **Finanční skóre – metodika** | S1+S3 (4×25b) vs S2 (3×gradient průměr) | 🔴 **Otevřené** – nutno ověřit v kódu, která metodika je aktuální. Možné, že obě existují (různé účely) |
| 2 | **ČNB limity (DSTI/DTI)** | S1 (DSTI <40%, DTI <800%) vs S2/S3 (DSTI <35%, DTI <700%) | ✅ S2/S3 jsou aktuální – viz `decisions.md` tabulka historických limitů (ADR sekce). S1 hodnoty zastaralé. 🔗 `decisions.md` sekce 1 |
| 3 | **Sezónní koeficienty – důvody** | Čísla stejná, vysvětlení se liší | 🟢 Jen kosmetické, ponecháno jako historie |

---

## 1. FINANČNÍ SKÓRE (Finanční zdraví)

> 🔴 **Konflikt:** Existují dvě různé metodiky finančního skóre napříč sessions.
> **Akce:** Ověř v `premium.js` (funkce `computeFinancialScore(D)`), která je aktuální.

### 1.A Metodika A – 4 složky × 25 bodů = 100 **(Session 1 + Session 3)**
Skóre se počítá ze 4 složek, každá max 25 bodů.
Funkce: `computeFinancialScore(D)` v `premium.js` **(Session 3)**.

#### Složka 1 – Příjmy vs. Výdaje (max 25 b)
```
expRatio = totalExp / totalInc

expRatio ≤ 0.50  →  25 b  🟢 Výdaje pod kontrolou
expRatio ≤ 0.70  →  20 b  🟡
expRatio ≤ 0.85  →  14 b  🟡
expRatio ≤ 1.00  →   7 b  🟠
expRatio >  1.00  →   0 b  🔴 Výdaje překračují příjmy
Bez dat           →  12 b  (neutrální)
```

#### Složka 2 – Zadluženost (max 25 b)
```
DSTI = měsíční_splátky / čistý_příjem × 100       (S1)
DSTI = měsíční_splátky / baseIncome × 100         (S3, přesnější)
DTI  = celkový_dluh    / roční_příjem  × 100

Bez dluhů                    →  25 b
DSTI ≤ 20 % AND DTI ≤ 300 %  →  25 b  🟢
DSTI ≤ 35 % AND DTI ≤ 600 %  →  18 b  🟡
DSTI ≤ 50 % AND DTI ≤ 900 %  →  10 b  🟠
Jinak                         →   3 b  🔴
```

#### Složka 3 – Úspory & rezerva (max 25 b)
```
savingRate     = (totalInc - totalExp) / totalInc × 100
monthsReserve  = zůstatek_spořicích_peněženek / měsíční_příjem   (S1)
monthsReserve  = savBalance / baseIncome                          (S3)

savingRate ≥ 20 % AND monthsReserve ≥ 3      →  25 b  🟢
savingRate ≥ 10 % AND monthsReserve ≥ 1      →  18 b  🟡
savingRate ≥  5 % OR  monthsReserve ≥ 0.5    →  10 b  🟠
Bez příjmů                                     →  12 b  (neutrální)
Jinak                                          →   3 b  🔴
```

#### Složka 4 – Trend 3 měsíce (max 25 b)
```
Porovnání aktuálního měsíce s předchozím:
  incImprove  = totalInc ≥ prevInc    (příjmy rostou)
  expImprove  = totalExp ≤ prevExp    (výdaje klesají)
  salImprove  = (totalInc-totalExp) ≥ (prevInc-prevExp)  (saldo roste)

Počet pozitivních podmínek:
  3 z 3  →  25 b  🟢 Pozitivní trend
  2 z 3  →  20 b
  1 z 3  →  12 b  🟡 Stabilní
  0 z 3  →   5 b  🔴 Zhoršující se trend
  Nedostatek dat → 17 b (neutrální)
```

#### Celkové hodnocení
```
total = složka1 + složka2 + složka3 + složka4  (max 100)

≥ 90  →  🏆 Výborné     (#4ade80 zelená)
≥ 75  →  ⭐ Velmi dobré (#60a5fa modrá)
≥ 60  →  👍 Dobré       (#a78bfa fialová)
≥ 45  →  📊 Průměrné    (#fbbf24 žlutá)
≥ 30  →  ⚠️ Rizikové    (#fb923c oranžová)
<  30  →  🚨 Kritické    (#f87171 červená)
```

---

### 1.B Metodika B – 3 složky × 0–100, průměr **(Session 2)**

> ⚠️ Tato metodika je **odlišná** od 1.A. Nejedná se jen o jiné číselné hodnoty, ale o
> jiný matematický model. Je možné, že se používá jinde v aplikaci (např. pro komponenty)
> nebo byla v určité fázi vývoje aktivní a později nahrazena. **Nutno ověřit.**

#### 1.B.1 Výdajové zdraví (`expScore`)
```
ratio = výdaje_měsíce / příjmy_měsíce

ratio ≤ 0.70 → expScore = 100                                    (výdaje < 70 %)
ratio ≤ 0.90 → expScore = 100 - (ratio-0.70)/0.20 × 30           (100 → 70)
ratio ≤ 1.00 → expScore =  70 - (ratio-0.90)/0.10 × 30           ( 70 → 40)
ratio > 1.00  → expScore = max(0, 40 - (ratio-1.00) × 40)        ( 40 →  0)

Bez příjmů: výdaje > 0 → 0; výdaje = 0 → 50
```

#### 1.B.2 Zdraví kategorie (`computeCatHealth`)
```
limit = min(baseIncome × healthPct/100, healthAmt)
ratio = utraceno / limit

Pro VÝDAJOVÉ kategorie (maximum):
  ratio ≤ 0.80 → catScore = 100
  ratio ≤ 1.00 → catScore = 100 - (ratio-0.80)/0.20 × 30   (100 → 70)
  ratio ≤ 1.50 → catScore =  70 - (ratio-1.00)/0.50 × 50   ( 70 → 20)
  ratio > 1.50  → catScore = max(0, 20 - (ratio-1.50) × 20) ( 20 →  0)

Pro SPOŘICÍ kategorie (minimum – chceme utratit ASPOŇ tolik):
  minPct = baseIncome × healthPct/100
  ratio = utraceno / minPct
  catScore = min(100, round(ratio × 100))

Bez limitu (healthPct=null A healthAmt=null): funkce vrátí null → přeskočit
```

#### 1.B.3 Rozpočtové zdraví (`budgetScore`)
```
catScores = [computeCatHealth(cat) pro každou kategorii s limitem]
budgetScore = round(průměr(catScores))
Výchozí (žádná kategorie s limitem): 75
```

#### 1.B.4 Úsporové zdraví (`savingScore`)
```
savingCats = kategorie s isSaving=true
totalSaved = součet výdajů v savingCats za aktuální měsíc
minSaving = baseIncome × 0.10   (doporučeno min 10 % příjmu)

savingScore = min(100, round(totalSaved / minSaving × 100))
Výchozí (bez spořicích kategorií): 50
```

#### 1.B.5 Celkové skóre
```
overall = round((expScore + budgetScore + savingScore) / 3)

Interpretace:
  71–100 → Zelená  ✅ (dobré)
  41–70  → Žlutá   ⚠️ (průměrné)
   0–40  → Červená 🚨 (špatné)
```

---

## 2. DTI a DSTI (ČNB limity)

> ⚠️ **Konflikt limitů mezi sessions** – viz tabulka níže.

Funkce: `renderDTISection(D, baseIncome)` v `projects.js` **(Session 3)**.

### Vzorce
```
DTI  = celkový_dluh / roční_příjem × 100         (Debt-To-Income ratio)
DSTI = měsíční_splátky / měsíční_příjem × 100    (Debt-Service-To-Income ratio)

baseIncome = computeBaseIncome(D)   ← viz sekce 10

měsíční_splátky = suma d.payment pro všechny dluhy s frekvencí:
  monthly   → payment
  weekly    → payment × 4.33   (365/12/7)
  biweekly  → payment × 2.17   (365/12/14)
```

### Limity – historický vývoj mezi sessions

| Sesion | DSTI bezpečné | DSTI rizikové | DSTI kritické | DTI bezpečné | DTI rizikové | DTI kritické |
|---|---|---|---|---|---|---|
| **S1** | < 40 % | 40–50 % | > 50 % | < 800 % | 800–1000 % | > 1000 % |
| **S2** | < 35 % | 35–45 % | > 45 % | < 700 % | 700–900 % | > 900 % |
| **S3** | < 35 % | 35–50 % | > 50 % | < 700 % | 700–900 % | > 900 % |

**Poznámka S3:** DSTI ČNB limit je MAX 50 % (od 2023, dříve 45 %). Nejspíš to vysvětluje
rozdíl mezi S2 a S3 u DSTI horní hranice.

**Aktuální stav:** Pravděpodobně verze S3 (nejnovější), ale **ověř v kódu**.

### Historické limity napříč sessions **(Merge Session 1-3)**

| Session | DSTI bezpečné | DSTI rizikové | DSTI kritické | DTI bezpečné | DTI rizikové | DTI kritické |
|---|---|---|---|---|---|---|
| **S1** | < 40 % | 40–50 % | > 50 % | < 800 % | 800–1000 % | > 1000 % |
| **S2** | < 35 % | 35–45 % | > 45 % | < 700 % | 700–900 % | > 900 % |
| **S3** | < 35 % | 35–50 % | > 50 % | < 700 % | 700–900 % | > 900 % |

**Poznámka S3:** DSTI ČNB limit je MAX 50 % (od 2023, dříve 45 %). Vysvětluje rozdíl S2 vs S3 u DSTI horní hranice.

---

## 3. VÝPOČET SPLÁTKOVÉHO KALENDÁŘE **(Session 1)**

### Annuitní splátka
```
payment = principal × [r(1+r)^n] / [(1+r)^n - 1]

kde:
  r = roční_úrok / 100 / periodsPerYear
  n = počet splátek (zadáno nebo defaultně 24)

periodsPerYear:
  monthly:   12
  biweekly:  26
  weekly:    52
```

### Průběh splácení (`generateSchedule`)
```
Pro každé období t:
  interest      = zbývající_jistina × ratePerPeriod
  principalPart = payment − interest
  remaining     = remaining − principalPart

Limit: max 600 let (= periodsPerYear × 600)
Zastavení: remaining ≤ 0.5 Kč nebo principalPart ≤ 0 (úrok ≥ splátce)
```

### Amortizace dluhu **(Session 3)**
```
Pro každou splátku v amortizačním plánu (schedule):
  interest   = zbývající_dluh × (roční_úrok / 12 / 100)
  principal  = splátka − interest
  balance    = zbývající_dluh − principal
```

### RPSN – Newton-Raphson **(Session 1)**
```
Hledáme r tak, aby:
  Σ(payment_t / (1+r)^t) = principal

Počáteční odhad:
  r₀ = max(0.0001, (totalInterest / principal) / (n/2) / periodsPerYear)

Iterace (max 200×):
  NPV  = -principal + Σ(payment_t / (1+r)^t)
  dNPV = -Σ(t × payment_t / (1+r)^(t+1))
  r    = r - NPV/dNPV

Clamp:
  r ≤ 0 → r = 0.00001
  r > 10 → r = 0.5  (zamez divergenci)

Výsledek:
  RPSN = ((1 + r)^periodsPerYear − 1) × 100

Optimalizace výkonu: počítá se max z prvních 360 splátek
```

> **Pozn.:** Session 3 uvádí RPSN jako **placeholder pro budoucí rozšíření** (viz sekce „Placeholders"),
> ale podle S1 je už implementovaný (vyřešeno v FIX-001, verze v5.75–5.77, viz `bugs.md`).
> Tj. aktuálně hotovo.

---

## 4. PREDIKČNÍ SYSTÉM

### 4.1 Základní průměr kategorie – `getHistAvg(catId, sub, forM, forY, D)` **(Session 1 + 3)**
```
1. Vezmi všechny transakce kategorie catId s typem 'expense' PŘED (forM, forY)
2. Seskup po měsících: key = "YYYY-M" → suma výdajů
3. průměr = suma / počet_měsíců

Vrátí: null pokud žádná historická data
```

### 4.2 Personalizované sezónní koeficienty – `computePersonalSeason(catId, sub, D)` **(Session 3)**
```
Podmínka: min. 2 různé roky dat

1. Seskup transakce po rok-měsíc: byYearMonth["2024-3"] = suma
2. Pro každý měsíc m (0–11): monthAvg[m] = suma přes roky / počet roků
3. overallAvg = průměr všech monthAvg (jen nenulové)
4. koeficient[m] = monthAvg[m] / overallAvg
   pokud chybí data: koeficient[m] = SEASON[m].mult (globální fallback)

Vrátí: pole 12 koeficientů nebo null (< 2 roky dat)

Příklad (Doprava s opravou auta v Březnu):
  [0.85, 0.90, 8.50, 0.80, 0.75, ...]  ← Březen = 8.5× průměr
```

### 4.3 Globální sezónní koeficienty (`SEASON`) **(všechny sessions)**
```javascript
SEASON = {
  0:  { mult: 0.85 },  // Leden
  1:  { mult: 1.05 },  // Únor
  2:  { mult: 1.00 },  // Březen
  3:  { mult: 1.02 },  // Duben
  4:  { mult: 1.15 },  // Květen
  5:  { mult: 1.10 },  // Červen
  6:  { mult: 1.10 },  // Červenec
  7:  { mult: 1.08 },  // Srpen
  8:  { mult: 1.05 },  // Září
  9:  { mult: 1.00 },  // Říjen
  10: { mult: 1.12 },  // Listopad
  11: { mult: 1.35 },  // Prosinec
}
```

#### Důvody pro měsíce (konsolidace napříč sessions)
```
Leden    (0.85)  Úsporný po Vánocích               (S1, S3)
Únor     (1.05)  Valentýn                          (S2)
Březen   (1.00)  Normál                            (S2)
Duben    (1.02)  Velikonoce                        (S2)
Květen   (1.15)  Dovolená, MDŽ, jarní výlety      (S1 "léto se blíží" / S2 / S3)
Červen   (1.10)  Léto začíná                       (S2)
Červenec (1.10)  Hlavní letní sezóna               (S2)
Srpen    (1.08)  Léto končí                        (S2)
Září     (1.05)  Škola začíná                      (S2)
Říjen    (1.00)  Normál                            (S2)
Listopad (1.12)  Předvánoční nákupy                (S1, S3)
Prosinec (1.35)  Vánoce (nejvyšší)                 (všechny)
```

### 4.4 Detekce trendu – `detectTrend(catId, sub, D)` **(Session 3)**
```
Podmínka: min. 4 měsíce s daty (po outlier removal)

1. Posledních 12 měsíců s nenulovou hodnotou → monthData[]
2. Outlier removal: odstraň hodnoty > 3 × medián
   (ochrana před jednorázovými výdaji – servis auta, dovolená)
3. Rozděl na:
   older = první polovina monthData
   newer = druhá polovina (novější)
4. avgOlder = průměr older
   avgNewer = průměr newer
5. pct = (avgNewer − avgOlder) / avgOlder × 100

Výstup:
  pct > +15 % → trend: 'up'    (výdaje rostou)
  pct < −15 % → trend: 'down'  (výdaje klesají)
  jinak        → trend: 'stable'

Proč 15 %? Menší změny jsou statistický šum, ne skutečný trend.
```

**Související ADR:** „Min. 4 měsíce pro trend detekci" a „Outlier removal" v `decisions.md`.
Historický bug viz `bugs.md` FIX-030 (Trend +852 % z opravy auta).

### 4.5 Hlavní predikce – `predictCat(catId, sub, m, y, data)` **(Session 3)**
```
výsledek = baseAvg × seasMult × trendMult + bdayBoost

baseAvg = getHistAvg() nebo aktuální měsíc jako základ

seasMult:
  má personal season (≥ 2 roky dat)?
    ANO: personalSeason[m] × 0.8 + SEASON[m].mult × 0.2     ← blend 80/20
    NE:  SEASON[m].mult                                      ← globální konstanta

trendMult:
  trend 'up':   1 + min(pct/100 × 0.5, +0.15)    ← max +15 %
  trend 'down': 1 + max(pct/100 × 0.5, −0.15)    ← max −15 %
  stable:       1.0

bdayBoost:
  kategorie.name.includes('dárek') → přidej hodnoty narozeninových dárků ve měsíci m
```

**Jednodušší verze (Session 1):**
```
predikce = round(histAvg × SEASON[m].mult) + bdayBoost
```
S3 tuto formuli rozšířila o personal season blend a trend modifier.

### 4.6 Roční předpoklad – `computeYearForecast(catId, sub, year, D)` **(Session 3)**
```
Sloupec "Předpoklad YTD":
  Pro každý měsíc m (0–11):
    m ≤ curMonth → getActual(catId, sub, m, year, D)   ← reálná data
    m > curMonth → predictCat(catId, sub, m, year, D)  ← predikce
  výsledek = suma všech 12 měsíců

Sloupec "Odhad roku":
  = suma predictCat() pro všech 12 měsíců (VŽDY predikce, nikdy actual)
  → čistě prediktivní hodnota nezávislá na aktuálních datech
```

---

## 5. COICOP MAPOVACÍ ENGINE **(Session 1 + 2)**

### Priorita mapování
```
1. Keyword match (confidence 70)
   → název transakce.toLowerCase().includes(keyword)
   → Příklady: "lidl"→1, "netflix"→9, "shell"→7, "mcdonald"→11

2. Admin override z Firebase keyword_overrides/
   → Přepisuje výchozí pravidla z kódu

3. Category match (confidence 50)
   → User kategorie transakce → COICOP skupina

4. Subcategory match (confidence 30)

5. Fallback → skupina 12 (Ostatní), confidence 0
```

### COICOP skupiny a průměry ČSÚ 2024
```
ID  Název                         Kč/os/měs  Barva
 1  Potraviny a nealk. nápoje      3 300     #4ade80 🟢
 2  Alkohol a tabák                  310     #f59e0b 🟡
 3  Oblečení a obuv                  400     #f472b6 🩷
 4  Bydlení a energie              4 000     #60a5fa 🔵
 5  Vybavení domácnosti              500     #a78bfa 🟣
 6  Zdraví                           500     #f87171 🔴
 7  Doprava                        1 800     #fb923c 🟠
 8  Komunikace                       350     #34d399 💚
 9  Rekreace a kultura             1 100     #e879f9 🩻
10  Vzdělávání                       150     #2dd4bf 🩵
11  Restaurace a ubytování           600     #facc15 🟡
12  Ostatní zboží a služby           400     #94a3b8 ⚫
13  Transfery a ostatní              200     #cbd5e1 ⚪
```

> ⚠️ **Plánovaný rework:** COICOP engine potřebuje revizi – viz `todo.md` TODO-048.

---

## 6. OECD SPOTŘEBNÍ JEDNOTKY **(všechny sessions)**

Funkce: `calcOECD(adults, ch013, ch14)` v `admin.js` **(Session 3)**.
Standard: OECD-modified scale.

```
ekvivalent = 1.0
           + 0.5 × (adults − 1)    [další dospělí]
           + 0.5 × ch14             [děti 14+]
           + 0.3 × ch013            [děti 0–13]

Zkrácený zápis **(Merge Session 1-3):**
  equiv = 1.0 + (adults − 1) × 0.5 + ch14 × 0.5 + ch013 × 0.3

Váhy:
  1. dospělý    → 1.0  (referenční)
  každý další   → 0.5  (sdílí domácnost)
  dítě 14+      → 0.5  (teenager, podobné potřeby)
  dítě 0–13     → 0.3  (nižší spotřeba)

Průměr ČR (ČSÚ): 2.15 spotřebních jednotek   (S1)

Příklady:
  Single                   → 1.0
  Pár                      → 1.5
  Pár + 1 dítě 0–13        → 1.8
  Pár + 2 děti 0–13        → 2.1
  Rodina 2+2 (14+)         → 2.5

Přepočet průměrů ČSÚ:
  avg_domácnost = avg_osoba × ekvivalent
  housingEquiv  = výdaj / ekvivalent
```

---

## 7. COMPLETENESS SCORE **(Session 1)**
Přesnost srovnání ČR:
```
completeness% = počet COICOP skupin s výdaji > 0 / 13 × 100

≥ 80 %  →  🟢 Přesné
≥ 50 %  →  🟡 Orientační
<  50 %  →  🔴 Nepřesné

Detekce anomálií (flagy):
  IF has_income && coicop[4] == 0  →  "chybí Bydlení a energie"
  IF has_income && coicop[1] == 0  →  "chybí Potraviny"
  IF totalMonthly < 3 000 Kč       →  "data jsou velmi neúplná"
```

---

## 8. SPLIT TRANSAKCE **(Session 1 + 2)**

### Datová struktura
```
Parent: { ...tx, splitId: "split_1234", splitParent: true }
Child:  { ...tx, splitId: "split_1234", splitParent: false }
```

### Anti double-counting
```
Zobrazit:  !t.splitId || t.splitParent
Součty:    pouze parent nebo transakce bez splitId
Validace:  sum(children.amounts) ≈ parent.amount (tolerance ±0.01)
```

### UI logika **(Session 1)**
- Tlačítko ✂️ pouze na transakcích bez `splitId` a bez `splitParent`
- První řádek modal = hlavní kategorie (**readonly**, dopočítává se)
- Autofill: `first.value = total - sum(ostatní řádky)`
- Overlay klik nezavírá modal (výjimka v event handleru)

**Související ADR:** „Split transakce: parent zachovává původní částku" v `decisions.md` (ADR-008).

---

## 9. IMPORT DAT

### 9.1 Detekce formátu CSV **(Session 1 + 2)**
```
Auto-detekce banky dle záhlaví CSV:
  contains "protiúčet"           → Fio banka
  contains "popis transakce"     → Air Bank
  contains "datum zaúčtování"    → ČSOB
  contains "datum splatnosti"    → KB
  contains "název protistrany"   → Raiffeisenbank
  jinak                          → Naše šablona
```

### 9.2 Specifika bank **(Session 2)**
```
Banka    Oddělovač  Kódování     Header řádek  Datum sloupec
────────────────────────────────────────────────────────────
Fio      ;          UTF-8         0             'datum'
AirBank  ;          UTF-8         0             'datum provedení'
ČSOB     ;          UTF-8         0             'datum zaúčtování'
KB       ;          windows-1250  16            'datum provedeni'
RB       ;          UTF-8         0             'datum'
Šablona  ;          UTF-8         0             'datum'
```

### 9.3 Detekce kódování
```
1. TextDecoder('utf-8', {fatal:true}) → pokud selže
2. TextDecoder('windows-1250')
```

### 9.4 Hledání hlavičky (autodetekce)
```
Prochází řádky 0–29
Najde první řádek obsahující 'datum' AND ('castka'|'částka'|'objem'|'amount')
```

### 9.5 Parsování datumu **(Session 1)**
```
DD.MM.YYYY  →  YYYY-MM-DD
YYYY-MM-DD  →  YYYY-MM-DD (beze změny)
MM/DD/YYYY  →  YYYY-MM-DD
```

### 9.6 Parsování částky **(Session 2)**
```
amtStr = rawAmt.replace(/\s/g,'').replace(',','.').replace(/[^0-9.\-]/g,'')
amt    = parseFloat(amtStr)
type   = amt < 0 ? 'expense' : 'income'
amount = Math.abs(amt)
```

---

## 10. DETEKCE DUPLIKÁTŮ

### 10.1 Jednoduchá detekce (import CSV) **(Session 1)**
```
IS DUPLICATE IF:
  t.date === r.date
  && |t.amount - r.amount| < 0.01
  && t.name.slice(0,10) === r.name.slice(0,10)
```

### 10.2 Skóre duplicity – `calcDupScore` **(Session 2)**
Skóre 0–100 pro každý pár (importovaná × existující transakce):

| Kritérium | Body |
|---|---|
| Datum ±1 den | +30 |
| Datum ±3 dny | +10 |
| Částka ±0.01 Kč | +30 |
| Částka ±5 Kč | +20 |
| Částka ±50 Kč | +5 |
| Stejný typ | +10 |
| Stejný název (přesný) | +30 |
| Název A ⊂ B nebo B ⊂ A | +20 |
| Sdílená slova >2 znaky | +5/slovo (max 15) |

```
Celkové skóre:
  ≥ 75 → 🔴 Pravděpodobný duplikát (výchozí: NEzaškrtnuto)
  25–74 → 🟡 Možný duplikát        (výchozí: zaškrtnuto)
   < 25 → 🟢 Nová transakce        (výchozí: zaškrtnuto)

Limity: max 500 transakcí/import, zobrazení po 50 (stránkování)
```

### 10.3 Jaro-Winkler detekce – `duplicates.js` **(Session 3)**

#### Jaro Similarity
```
matchDist = ⌊max(|s1|, |s2|) / 2⌋ − 1   (okno pro shodu)
m         = počet shodných znaků v okně
t         = počet transpozic / 2

jaro = (m/|s1| + m/|s2| + (m−t)/m) / 3

Speciální případ: jaro = 0 pokud m = 0
```

#### Jaro-Winkler
```
prefix = délka společného prefixu (max 4 znaky)
p      = 0.1 (scaling factor)

jaroWinkler = jaro + prefix × p × (1 − jaro)
```

#### Prahy pro detekci
```
jw ≥ 0.92  → "přesný duplikát"     (červeně)
jw ≥ 0.80  → "podobný název"       (žlutě)
jinak      → není duplikát

Časové okno:
  ±5 dní → "opožděné zaúčtování"   (modře)

Skóre snížení (penalizace):
  různá podkategorie → ×0.85
  různý typ          → ×0.0 (automaticky vyloučeno)
  různá cena > 20 %  → snížení váhy
```

---

## 11. BANK BALANCE (Zůstatek banky) **(Session 2 + 3)**

Funkce: `computeBank(D)` v `helpers.js`.

```
startBalance = S.bank.startBalance (nastavitelné v Nastavení)
balance      = startBalance

Pro každý měsíc s transakcemi (chronologicky do aktuálního):
  balance += součet_příjmů(měsíc) - součet_výdajů(měsíc)

return balance
```

**Session 3 zpřesnění:**
```
bank_transakce = transakce přiřazené k peněžence typu 'bank'
Implementace:   iteruje přes všechny unikátní rok-měsíc páry, sumuje incSum − expSum
```

---

## 12. NET WORTH (Čistý majetek) **(Session 3)**

Funkce: `computeNetWorth(D)` v `premium.js`.

```
netWorth = suma(zůstatky všech peněženek) − suma(zbývající dluhy)

computeWalletBalance(walletId, D):
  startBalance + příjmy na peněženku − výdaje z peněženky

Pokud žádné peněženky → použije computeBank(D)
```

---

## 13. FINANČNÍ OBRAZ – Skóre zlepšení **(Session 2)**

Porovnání první vs. poslední měsíc z posledních 6 měsíců:
```
trendX = (last.X - first.X) / |first.X| × 100  [%]

Výchozí skóre: 50

Příjmy rostou (>5%):     +15 | klesají (<-5%):   -15
Výdaje klesají (<-5%):   +15 | rostou (>10%):    -15
Úspory rostou (>10%):    +15 | klesají (<-10%):  -15
Dluh klesá (<-5%):       +15 | roste (>5%):      -15

score = max(0, min(100, score))

Interpretace:
  ≥ 65 → Zlepšuji se 📈
  40–64 → Stagnuji ↔️
   < 40 → Zhoršuji se 📉
```

---

## 14. COMPUTEBASEINCOME **(Session 3)**

Funkce: `computeBaseIncome(D)` v `projects.js`.

```
1. Najdi kategorie označené stable=true (stabilní příjem, např. výplata)
2. Pokud žádná stable kategorie → return 0
   FALLBACK (v6.40): průměr všech příjmů za poslední 3 měsíce
3. Pro každý z posledních 3 měsíců:
     monthInc = suma příjmů ve stable kategoriích
4. baseIncome = (měsíc1 + měsíc2 + měsíc3) / 3

Poznámka: měsíc s 0 příjmem se počítá jako 0 (nezahazuje se)
  → konzervativní odhad příjmu
```

**Související bugfix:** viz `bugs.md` FIX-027 (DTI/DSTI = 0% při chybějící stable kategorii).

---

## 15. NAROZENINOVÝ BONUS **(Session 1 + 3)**

```
IF kategorie.name.includes('dárek'):
  bdayBoost = Σ(birthday.gift pro narozeniny v daném měsíci)
```

Přičítá se k predikci: `predikce = baseAvg × seasMult × trendMult + bdayBoost`.

---

## 16. BOX PLOT (Krabicový graf) **(Session 2)**

Pro roční tabulku – statistiky měsíčních výdajů:

```
validMonths = nenulové měsíce seřazené vzestupně
n = validMonths.length

Q1       = validMonths[floor(n/4)]       (1. kvartil)
Q3       = validMonths[floor(3n/4)]      (3. kvartil)
Medián   = validMonths[floor(n/2)]
IQR      = Q3 - Q1                        (mezikvartilové rozpětí)
Min      = validMonths[0]
Max      = validMonths[n-1]
Avg      = sum/n                          (průměr, zobrazen jako ×)
Std. odchylka = sqrt(Σ(xi - avg)² / n)
```

> ⚠️ **Plánovaný přesun** – viz `todo.md` TODO-009 (Box plot ve špatné záložce).

---

## 17. DETEKTOR ÚSPOR – Logika **(Session 2)**

```
1. Předplatná:
   Projdi transakce aktuálního měsíce (type='expense')
   Pro každou hledej klíčové slovo (netflix, spotify, patreon, google, youtube...)
   Pokud nalezeno → přidej doporučení s úsporou 40 % aktuální částky
   Ulož do Firebase: community/subscriptions/{kw}/count++

2. Bankovní poplatky:
   Transakce obsahující 'poplatek'|'vedení účtu'|'banka'
   Pokud součet > 100 Kč/měs → doporuč přejít na bezpoplatkový účet
   Potenciální úspora: 80 % poplatků

3. Pojištění:
   Transakce v kategorii 'Pojištění'
   Pokud > 1 000 Kč/měs → doporuč srovnání na srovnavaci.cz
   Potenciální úspora: 15–25 %

4. Limit kategorií:
   Kategorie kde utraceno > limit (healthAmt nebo healthPct)
   Zobraz jako doporučení ke snížení výdajů

5. Drahé půjčky:
   Půjčky s úrokem > 10 % → doporuč refinancování
```

**Související ADR:** „Detektor úspor z reálných transakcí" v `decisions.md` (ADR-015).

---

## 18. PREMIUM SYSTÉM **(Session 2)**

```
TRIAL_DAYS = 30

Nový uživatel:
  trialUntil = now + 30 × 24 × 60 × 60 × 1000  [ms]
  type = 'trial'

hasPremiumAccess():
  return (type === 'trial' && daysLeft > 0)
      || (type === 'premium' && premiumUntil > now)

Ceny:
  Měsíční:  99 Kč/měs
  Roční:   699 Kč/rok (ušetří 489 Kč)
```

> ⚠️ **Otevřené rozhodnutí:** Platební provider – GoPay vs Stripe/Paddle – viz `todo.md` TODO-022.

---

## 19. REFERRAL BODOVÝ SYSTÉM **(Session 3)**

```
Akce                            Body
───────────────────────────────────────
Registrace přes tvůj odkaz       +50
Aktivní měsíc (přihlašování)    +100
Upgrade na Premium               +300

Generování referral kódu:
  kód      = UID.slice(0,4).toUpperCase() + 4 náhodné znaky
  abeceda  = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  (bez O, 0, I, l)
  délka    = 8 znaků
  kolize   → přegeneruj poslední znak
```

---

## 20. SMART MONTH DETECTION **(Session 3, v6.40)**

```
Po načtení dat z Firebase:
  curTxs = transakce v (curMonth, curYear)

  IF curTxs.length = 0 AND transactions.length > 0:
    lastDate  = nejnovější datum z transactions[]
    lastM     = lastDate.getMonth()
    lastY     = lastDate.getFullYear()
    monthDiff = (curYear − lastY) × 12 + (curMonth − lastM)

    IF 0 < monthDiff ≤ 3:
      S.curMonth = lastM
      S.curYear  = lastY
      → auto-přechod na poslední aktivní měsíc

Proč max 3 měsíce? Větší skok by byl matoucí (uživatel by nevěděl, kde je)
```

**Související bugfix:** viz `bugs.md` FIX-032 (Dashboard prázdný v dubnu).

---

## 21. GETACTUAL – Skutečné výdaje **(Session 3)**

```javascript
getActual(catId, sub, m, y, D):
  = suma výdajů (type='expense', catId=catId, subcat=sub)
    v měsíci m roku y
    filtruje t.amount || t.amt || 0
```

**Související ADR:** „Ukládat obojí `amount` + `amt`" v `decisions.md` (kvůli kompatibilitě).

---

## 22. KLÍČOVÉ UTILITY FUNKCE **(Session 1)**

```javascript
getData()             // S nebo partnerData[viewingUid].data
save()                // saveToFirebase() nebo saveLocal()
fmt(n)                // celé číslo s mezerami: 1 234
fmtP(n)               // desetinné číslo: 12,50
getCat(id, cats)      // kategorie nebo fallback {name:"?",icon:"❓"}
getTx(m, y, D)        // transakce pro daný měsíc a rok
incSum(txs)           // součet příjmů
expSum(txs)           // součet výdajů
mapToCOICOP(tx)       // {coicopId: number, confidence: 0|30|50|70}
calcOECD(a,c013,c14)  // OECD spotřební jednotky (číslo)
calcAnnuity(p,r,ppy,n) // měsíční splátka
isAdmin()             // true pokud uid === 'LNEC8VNB2QPwIv6WWQ9lqgR4O5v1'
```

---

## 📝 Placeholders pro budoucí vzorce **(Session 3)**

### RPSN (Roční procentní sazba nákladů)
> ⚠️ **Pozor na rozpor:** Session 3 to uvádí jako placeholder, ale podle Session 1 už je
> implementováno (viz sekce 3 výše) a `bugs.md` uvádí FIX-001 (oprava RPSN z v5.75). Takže
> RPSN je hotové, S3 placeholder je zastaralý.

```
RPSN = [(1 + r)^n − 1] × 100
kde r = měsíční úroková sazba, n = počet měsíců
```

### Inflační korekce predikce
```
reálná_predikce = nominální_predikce / (1 + inflace)^roky
```
**Účel:** Zohlednit inflaci při předpovědi budoucích výdajů.

### Savings rate benchmark
```
savingRate_user = (příjmy − výdaje) / příjmy × 100
srovnání s průměrem ČR per household equivalence group
```

### COICOP rozšíření
- Soubor `data/coicop.json` (existuje, využití plánováno)
- Napojení kategorií na mezinárodní standard

---

---

## Scoring v2 – 4 nezávislé složky **(Session 8, ADR-043)**

Implementace v `premium.js` → `computeFinancialScore()`. Nasazeno v6.64 (FIX-078).

```
S1 Cash Flow (0–25):
  expRatio = totalExp / totalInc
  Lookup tabulka 26 řádků: expRatio ≤ 0.50 → 25b, ..., expRatio > 1.60 → 0b

S2 Zadluženost (0–25):
  DTI_score  = DTI lookup (0–13b):  DTI ≤ 100% → 13, ..., DTI > 900% → 0
  DSTI_score = DSTI lookup (0–12b): DSTI ≤ 10% → 12, ..., DSTI > 50% → 0
  S2 = DTI_score + DSTI_score

S3 Rezerva (0–25):
  monthsReserve = savBalance / baseIncome
  monthsReserve ≥ 6  → 25b
  monthsReserve ≥ 3  → 20b
  monthsReserve ≥ 1  → 12b
  monthsReserve ≥ 0.5 → 6b
  jinak              → 2b
  (Eliminuje dvojitý postih se S1 – starý kód trestal záporné saldo v obou S1 i S3)

S4 Spoření (0–25):
  activeSavingRate = sum(výdaje v isSaving=true kategoriích) / baseIncome × 100
  activeSavingRate ≥ 20% → 25b
  activeSavingRate ≥ 10% → 18b
  activeSavingRate ≥ 5%  → 10b
  activeSavingRate ≥ 1%  → 4b
  jinak                  → 0b

Konzistenční bonus (cap 100):
  Počet měsíců nepřetržitého zlepšení skóre:
  2 měsíce → +2b
  3 měsíce → +5b
  4 měsíce → +9b
  5 měsíce → +13b
  6+ měsíců → +15b

Celkové skóre = S1 + S2 + S3 + S4 + bonus (cap 100)
```

**FIX oproti v1:** Odstraněn dvojitý postih za záporné saldo. V1 trestalo S1 (expRatio > 1) i S3 (savingRate záporná). V2 S3 měří pouze rezervu (monthsReserve), ne míru úspor.

**🔗 Cross-reference:** `decisions.md` ADR-043, FIX-078

---

## isBalancing – KB Multiměnové transakce **(Session 8)**

```
isBalancing: boolean (default: false)

Komerční banka vytváří pro EUR platby 3 záznamy:
  1. Původní EUR výdaj  → isBalancing: false  (počítá se do expSum)
  2. Vyrovnávací příjem → isBalancing: true   (vyloučen z incSum/expSum)
  3. Vyrovnávací výdaj  → isBalancing: true   (vyloučen z incSum/expSum)

Pravidlo v helpers.js (FIX-073):
  incSum(txs) = sum(t.amount || t.amt || 0 for t where type='income' AND !t.isBalancing)
  expSum(txs) = sum(t.amount || t.amt || 0 for t where type='expense' AND !t.isBalancing)

getActual(catId, sub, m, y, D):
  Filtruje !t.isBalancing při výpočtu skutečných výdajů.
```

**🔗 Cross-reference:** `architecture.md` sekce 18, FIX-069, FIX-073


---

## COICOP agregáty **(Session 9, TODO-082)**

### computeCoicopAggregates(txs, D)
```
result[coicop] += abs(tx.amount)  // pro každou expense transakci
  kde coicop = DEFAULT_CATEGORIES[tx.catId].coicop
            || coicopOverrides[tx.subcat]
            || D.categories[tx.catId].coicop  // admin přiřazení

Vrátí: {cats: {1: sum, 4: sum, ...}, unassigned: sum}
```

Upload do Firebase: `community/{month}/users/{uid}/coicop/{group}` (anonymně)
**🔗 Cross-reference:** ADR-044, `architecture.md` sekce Firebase paths

---

## Cena/kg tracking **(Session 9, TODO-084)**

### extractUnit(name)
```
pricePerUnit = price / (unitValue × qty)
  kde unitValue z názvu:
    "500g"  → 0.5 kg
    "1.5l"  → 1.5 l
    "250ml" → 0.25 l
    "3ks"   → 3 (počet kusů)

Uloženo: itemStats/{key}.pricePerUnit
```
**🔗 Cross-reference:** ADR-046

---

## Shrinkflation detektor **(Session 9, TODO-085)**

```
weightChange    = (lastWeight - firstWeight) / firstWeight × 100
shrinkflation   = weightChange < -2 %  // hmotnost klesla o více než 2 %
realPriceChange = (lastPricePerKg - firstPricePerKg) / firstPricePerKg × 100

Zobrazení: badge 🔻 Shrinkflation v záložce Zdražování
Podmínka zobrazení: min 2 záznamy s hmotností, weightChange < -2 %
```
**🔗 Cross-reference:** ADR-046, TODO-085


## Vzorce Session 10 (Finanční radar + predikce)

### OECD ekvivalent domácnosti
```
calcOECD = 1,0 + (dospělí − 1) × 0,5 + děti14+ × 0,5 + děti0–13 × 0,3
```
- ČSÚ srovnání: režim osoba → `avg_osoba`; režim domácnost → `avg_osoba × calcOECD`.

### Radar – konec měsíce a volné peníze
```
eomLeft     = očekávaný příjem − dosud utraceno − známé platby do konce měsíce
freeToSpend = příjem − utraceno − budoucí platby (rezerva)   // záporné = chybí na závazky
predEnd     = dosud utraceno + (denní tempo × zbývající dny)
denní tempo = dosud utraceno / počet dní s daty
```

### Denní graf – ideální tempo
```
idealPace[d] = příjem × (d / počet dní v měsíci)
```
- Žlutá referenční čára. Skutečné kumul. výdaje nad ní = utrácíš rychleji než rovnoměrně.

### Spending Pace (tempo utrácení)
```
pace = aktuální kumulativní výdaje (ke dni d) / historický průměr kumul. výdajů (ke dni d, 6 měs)
```
- < 0,9 = pomaleji (šetříš), 0,9–1,1 = normál, > 1,1 = rychleji než obvykle.

### Trend po týdnech od výplaty
```
týden w: dny [výplata + w×7 .. +6]
Kč/den = součet výdajů týdne / počet dní v týdnu   // férové i pro kratší poslední týden
```

### Financial Freedom Ratio
```
FFR = (pasivní příjem / měsíční výdaje) × 100
```

### Income Diversification (inverzní HHI)
```
HHI = Σ (podíl příjmové kategorie)²
skóre = (1 − HHI) normalizováno na 0–100
```

---

*Konsolidováno: 2026-04-16 | Doplněno z Milan merge S1-3: 2026-05-15 | Sessions: 1 → 10 | Poslední update: Session 10, 2026-06-01 | Autor: Milan Migdal*
*Poznámka ke konsolidaci: Claude consolidated merge S1-3 jako základ. Doplnění tabulky historických DSTI/DTI limitů (sekce 2) a zkráceného vzorce OECD (sekce 6) z Milanova merge `formulas_m1-3_2026-05-08.md`, označeno jako `(Merge Session 1-3)`. Sekce Completeness Score (sekce 7) byla již v Claude verzi přítomna.*

---

## Session 11 – poznámka k lineAmt helper

`lineAmt(it) = it.lineTotal ?? (it.price * (it.qty || 1))`

Helper pro výpočet skutečné ceny položky účtenky. Zpětně kompatibilní – staré záznamy bez `lineTotal` použijí `price × qty`. Viz ADR-059, explanations.md.

PARTNER_BONUS_PTS = 50 – bonus bodů za spárování partnera přes sdílený odkaz.

*Aktualizace Session 11: 2026-06-09*

---

## Doplnění Session 18 (2026-08-03)

### `computeObrazScore(series)` — skóre Finančního obrazu 0–100
```
raw = 50 + Σ příspěvků čtyř složek (příjmy, výdaje, úspory, zadluženost)
  každá složka: +15 / 0 / −15 podle směru změny mezi první a druhou polovinou okna
score = clamp(raw, 0, 100)
```
⚠️ Teoretický rozsah `raw` je −10 až 110 — krajní hodnoty 0 a 100 jsou tím pádem „přeplněné" (dosažitelné dřív, než by si je uživatel zasloužil). Zaznamenáno jako TODO-204, vzorec zatím beze změny.

### Monthly Score / N-měsíční Momentum Score
```
Monthly Score = computeObrazScore() za poslední měsíc okna
Momentum Score = Monthly(teď) − Monthly(začátek okna)
stálost = (počet meziměsíčních kroků nahoru) ÷ (počet kroků celkem) × 100 %
```

### Exp. Ratio (tabulka Měsíc po měsíci)
```
Exp. Ratio = výdaje měsíce ÷ příjmy měsíce
```

### Radar — Projekce konce měsíce (denní tempo)
```
denní tempo = dosavadní výdaje ÷ uplynulé dny měsíce
projekce výdajů = dosavadní výdaje + (denní tempo × zbývající dny)
projekce salda = příjmy − projekce výdajů
```
⚠️ Neobsahuje známé budoucí platby (nájem, splátky) — ty jsou v jiném čísle, „Kam směřuju" (viz `explanations.md` S18).

### Radar — horizont budoucích plateb (v9.76)
```
horizont (dny) = clamp(dny do konce zvoleného měsíce, min 30, max 400)
```

*Aktualizace Session 18: 2026-08-03*

---

## Session 19 — nové a opravené vzorce (v9.79–v9.98) **(2026-08-21)**

### ⚠️ OPRAVA: `getHistAvg()` — základ celého predikčního enginu
```
PŘED (chybně):  byMonth[k] += t.amt              // nominál, splity dvakrát
PO   (správně): byMonth[k] += txCZK(t, D)        // + !isBalancing
                                                 // + vyloučit rodiče splitu S dětmi
avg = Σ byMonth / počet měsíců
```
Filtr je **shodný s `getActual()`** — obě se zobrazují vedle sebe jako „odhad vs. skutečnost".
`isTransferTx` se **nefiltruje ani v jedné** (viz ADR-100).

### ⚠️ OPRAVA: `computeBaseIncome()` — vstup do celého skóre
```
monthInc = Σ txCZK(t, D)   pro t.type==='income' && t.catId===cat.id
```
Dřív `t.amount || t.amt`. Vstupuje do **S1, DTI, DSTI, S3, S4**.

### Kurzová ztráta (TODO-215)
```
kurzBanky = |amtCZK| / |amount|            // co banka reálně vzala za 1 jednotku
fair      = |amount| × fxRef               // co by to bylo za kurz ČNB
ztrata    = |amtCZK| − fair                // může být i záporná (výhodná směna)
prirazka% = (kurzBanky / fxRef − 1) × 100
```
Počítá se **jen** když má transakce `currency ≠ CZK`, `amtCZK` i `fxRef`.
Záznamy před v9.89 `fxRef` nemají — z výpočtu se vynechají a jejich počet se ukáže.

**Souhrn za období:**
```
celkovaPrirazka% = ztrataCelkem / (utracenoCZK − ztrataCelkem) × 100
```
Vážená **částkou**, ne průměr procent — jedna drobná nevýhodná směna by jinak
přebila deset velkých výhodných.

### Příští měsíc (TODO-211)
```
váha kategorie   = cat.stabilityWeight ?? (cat.stable ? 1 : 0)
úroveň jistoty   = 1 (šablona) | 2 (váha ≥ 0,5) | 3 (jinak, MIMO součet)

průměr příjmu    = Σ txCZK(příjmy kategorie za N měsíců) / N     // N = 6 dokončených
dopočet          = průměr − Σ(šablony téže kategorie)            // < 300 Kč se neukáže
den výskytu      = medián dne v měsíci z historie

odhad běžných výdajů = max(0, Σ predictCat(všechny výdajové kategorie)
                              − Σ známé platby s datem)
```
Odečet známých plateb je nutný — `predictCat` je počítá z historie, bez odečtu by
nájem a splátky vešly do součtu **dvakrát**.

**Průběžný zůstatek:** odhad běžných výdajů se rozpouští rovnoměrně
(`odhad / početDní` na den), aby křivka odpovídala realitě.

**Kotva výplatního cyklu** = den **největšího** 🟢/🟡 příjmu v kalendářním měsíci
(FIX-253), ne `radarPaydayInfo()`.

### Skóre aktivity uživatele (TODO-213)
```
objem     = min(60, round(aktivníDny30 / 20 × 60))
čerstvost = dny ≤ 1 → 40 | dny ≥ 30 → 0 | jinak round((1 − dny/30) × 40)
skóre     = objem + čerstvost                        // 0–100
```
Bez evidence aktivity vrací **null** — skóre se neukazuje vůbec.

### Měsíční review (TODO-198)
```
průměr hodnocení = Σ(priorita × txCZK) / Σ txCZK    // VÁŽENÝ částkou
pokrytí          = Σ txCZK(ohodnocené) / Σ txCZK(všechny výdaje)
```
Pod 15 % pokrytí se přidá varování. Vzorec se ukáže jen při **5+ útratách v koši**
a rozdílu **0,6+ bodu** mezi nejvyšším a nejnižším košem.

### Karta Projektu (TODO-217)
```
casPct   = uplynuléDny / celkemDní × 100
tempo    = utracenoPct / casPct × 100         // < 100 = utrácíš pomaleji než ubíhá čas
predikce = utraceno / casPct × 100            // lineární odhad, jen při casPct > 5
```

### Osa života (TODO-207/B)
```
hustota: ≤ 48 měsíců → po měsících
         ≤ 144       → po čtvrtletích
         > 144       → po letech

u slučovaných košů:  incA = Σ inc / početMěsíců    // PRŮMĚR na měsíc
                     cum  = Σ (inc − exp)          // skutečný součet
```
Průměr je nutný — jinak by přechod z měsíců na roky udělal umělý dvanáctinásobný skok.

### Peněžní vstupní pole (TODO-216)
```
baseToCzk(v)  = v × (1000 / czkToBase(1000))     // zadání → CZK k uložení
moneyInFill() = czkToBase(czk)                   // CZK → pole v základní měně
```
Při základní měně CZK je kurz 1,0 a obě funkce jsou identita.

---

## Session 19 — druhá vlna (v9.99–v10.03) **(2026-08-24)**

### ⚠️ ZMĚNA: Finanční skóre má dynamický jmenovatel (ADR-113)
```
PŘED:  total = round((Σ složek + bonus) / 310 × 100)
       chybějící data = neutrální hodnota (S1=36, S3=25, S4=18, S5=38, S2=plný počet)

PO:    složka je "avail" jen když ji lze změřit
       availMax = Σ max(avail složek)
       total    = availMax > 0 ? round(rawTotal / availMax × 100) : null
       prahy hodnocení se počítají z availMax, ne z 310
```

**Podmínky dostupnosti:**
| Složka | avail když |
|---|---|
| S1 | `totalInc > 0` |
| S2 | `debts.length > 0` **nebo** `_settings.hasDebts === false` |
| S3 | `monthsReserve !== null` |
| S4 | existuje kategorie `isSaving`/`isInvest` **a** `baseIncome > 0` |
| S5 | aspoň jedna kategorie má `healthPct > 0` nebo `healthAmt > 0` |

Dopad: nový uživatel 217/310 = 70/100 → **nelze určit**; s příjmy a výdaji **48/100**.

### Kontrola úplnosti účtenky (ADR-115)
```
sum  = Σ lineAmt(it)                    // lineTotal ?? price × qty
diff = total − sum
ok   = |diff| ≤ 1 Kč
```
Bez `total` nebo bez položek se nekontroluje (vrací `null`).

### Klíč položky v Inflaci (ADR-112)
```
key = název
      → lowercase, trim
      → normalize('NFD'), odstranit diakritiku
      → 1,5 → 1.5
      → interpunkce na mezeru, sloučit mezery
      → každé slovo BEZ číslice zkrátit na 5 znaků
```
Čísla a procenta zůstávají. `POLOTUC.` ~ `polotučné` se spáruje, `1,5%` a `3,5%` ne.

### Cena za jednotku v Inflaci (FIX-269)
```
qtyRaw = max(0,001, it.qty || 1)
lineTot = it.lineTotal > 0 ? it.lineTotal : null
price   = lineTot != null ? lineTot / qtyRaw : it.price
```
U váženého zboží je `qty` hmotnost, takže `lineTotal/qty` vyjde Kč/kg — stejná
jednotka jako `it.price`.

### Komunitní benchmark: medián (TODO-225)
```
med(arr) = seřadit → liché: prostřední, sudé: průměr dvou prostředních
```
Použito u příjmu, výdajů, míry úspor i jednotlivých kategorií.
**Minimální počet uživatelů se nezavádí** (rozhodnutí Milana) — při jediném
přispěvateli je medián roven jeho hodnotě, což je korektní.

### Detektor: nálezy se nepřekrývají (ADR-114)
```
_claimed = Set()
_free(arr)  = arr.filter(t => !_claimed.has(t.id))
_claim(arr) = arr.forEach(t => _claimed.add(t.id))
```
Souhrn:
```
dolní = Σ saving(doložitelné)     // Bankovní, Refinancování, Kurzy
horní = dolní + Σ saving(odhad)
```

### Karta Projektu — tempo (TODO-217)
```
casPct   = uplynuléDny / celkemDní × 100
tempo    = utracenoPct / casPct × 100      // < 100 = utrácíš pomaleji než ubíhá čas
predikce = utraceno / casPct × 100         // jen při casPct > 5
```

### Platnost slevy v Nákupním seznamu (TODO-229)
```
age = dnes − latestDate  (dny)
age ≤ 7    → 'fresh'    plnohodnotný nález
age ≤ 30   → 'stale'    zobrazí se „BYLA SLEVA", do nálezu se NEPOČÍTÁ
age > 30   → 'expired'  nález zaniká
latestDate chybí → null → chová se jako dřív (zpětná kompatibilita)

nakupIsTriggered = drop >= alertPct  A ZÁROVEŇ  stav !== 'stale' && !== 'expired'
```

---

# Session 22 (2026-09-12 až 2026-09-16) · v10.59 → v10.82

> Nové a změněné vzorce ze Session 22.

### Finanční skóre v2 — vážený průměr (ADR-133/134)
```
sub_i     = mscInterpV2(kotvy_i, hodnota_i)      // 0–100 uvnitř složky
pokrytí   = Σ váha_i  (jen měřitelné složky)     // váhy dávají 100 %
total     = Σ (váha_i × sub_i) / pokrytí + bonus // 0–100
zobrazení = round(total × 3,1)                   // 0–310
```
Pod `pokrytí < 50 %` se `total` nevrací vůbec (`null`).

### S3 Rezerva (ADR-135)
```
měsíců = (spořicí peněženky + rezervní aktiva) / měsíční VÝDAJE
```
~~Dříve: / měsíční příjem~~

**Od v11.99 / v12.00 (Session 27, ADR-233, Milan 22. 10. 2026)** – `_s3Rezerva()` v premium.js:
```
měsíců = rezerva ke konci vybraného měsíce / Ø měsíčních výdajů za 6 měsíců

rezerva = peněženky hotovost + běžný účet + spořicí + jiné      (zůstatek dopočítaný z transakcí, walletBalanceAt)
        + aktiva úrovně „rezerva“ (spořicí účet, termínovaný vklad)   (hodnota z historie k tomu dni)
        + peníze v cílech (Virtuální peněženka)                   (vklady do toho dne, v12.00)
NEPOČÍTÁ SE: investice (peněženky i aktiva), penzijko, DIP, doplňkové penzijní spoření
             („dlouhodobé – při rychlém výběru neurčitá ztráta“), kreditní karty.

Ø výdajů = průměr expSum za 6 měsíců:
  minulý měsíc  → ten měsíc + 5 před ním
  aktuální měsíc (rozběhnutý) → 6 UZAVŘENÝCH měsíců před ním
  měsíce bez výdajů se vynechají; žádný uzavřený měsíc → výdaje vybraného měsíce (nový účet)
aktuální měsíc = stav k dnešku
```
Měřitelné, když existuje aspoň jedna započitatelná peněženka, rezervní aktivum nebo cíl s penězi a Ø výdajů > 0.
Stejná sada peněženek jako 🛟 Rezerva v Kalkulačkách (`KALK_LIKVIDNI`).

### Historie dluhu a 📜 Změny půjčky (v12.01, Session 27, ADR-234)
```
d.zbyvaKeDni = {den, castka}            // Zbývá podle výpisu k danému dni
d.zmeny = [{typ, den, castka, predtim}] // mimoradna | splatka | urok | navyseni | konsolidace
d.remaining (živý, dnes) = castka − navázané splátky (t.debtId) po dni − mimořádné/konsolidace po dni + navýšení po dni
zbytek ke dni X       = d.remaining + navázané splátky po X + mimořádné/konsolidace po X − navýšení po X
                        (konsolidovaná půjčka před d.vznik = 0)
splátka / úrok ke dni = poslední změna ≤ X; před první změnou její „predtim“
kontrola plánu        = jistina od data začátku, splátky k datům debtDatumSplatky, úrok a splátka podle změn,
                        mimořádné a navýšení → porovnání se Zbývá (tolerance max(500 Kč, 1 splátka, 2 % jistiny))
```
Nová splátka zapsaná s datem ≤ `zbyvaKeDni.den` zbytek nesnižuje (už je ve výpisu).

**v12.02 – kalendář a šablony:**
```
generateSchedule(d) = budoucí splátky z DNEŠNÍHO zbytku od první splátky ≥ dnes (num = pořadí od data začátku)
debtPlnyPlan(d)     = minulé splátky podle plánu (jistina od data začátku, splátka/úrok podle změn,
                      mimořádné a navýšení) + generateSchedule(d)
odplaceno           = jistina + navýšení − dnešní zbytek
splátka ze šablony  = transakce s debtId, kategorie Splátka, debtCeka → v den splátky sníží Zbývá
                      (debtAplikujCekajiciSplatky; ne když datum ≤ zbyvaKeDni.den)
```
Měsíční splátky (`computeMonthlyDebtPayments`) vynechávají půjčky se zbytkem 0.

### Čistý majetek ke dni (v11.98, Session 27)
```
peněženky  = walletBalanceAt(den)  – od zadaného zůstatku „ke dni“ (jako číslo v závorce v Transakcích)
cíle       = vklady do cílů s datem ≤ den
aktiva     = poslední zapsaná hodnota ≤ den + vklady z napojených transakcí po ní; bez historie = dnešní („· dnes“)
dluhy      = dnešní stav (v11.98) → od v12.01 zbytek ke dni (Historie dluhu výše)
den        = poslední den vybraného měsíce; aktuální/budoucí měsíc = dnes
```
Upozornění: hotovost nebo spořicí peněženka v mínusu v kterémkoli dni vybraného měsíce → chybí příjem/vklad.

### Měsíční objem trvalých závazků (FIX-333)
```
fixedTotal = Σ |částka| × převod(frekvence)
převod: týdně 52/12 · 14denně 26/12 · měsíčně 1 · čtvrtletně 1/3 · ročně 1/12
```
Vynechává příjmy, převody a ukončené šablony (`endDate` v minulosti).

### Finanční obraz v1 (ADR-138)
```
okno    = min(požadované, ⌊historie/2⌋)   // „Celkově" = novější půlka proti starší
hodnota = 100 + Σ(váha_i × sub_i)/pokrytí + bonus_úsilí
```
Rozsah 0–200, **neořezává se**.

### Reálný růst příjmu (ADR-141)
```
hrubý  = (Ø příjem za okno − Ø příjem za předchozí okno) / předchozí × 100
roční  = hrubý × (12 / délka okna)
reálný = roční − inflace          // inflace: osobní → ČSÚ → 3 %
```

### Dopad životního stylu
```
změna = rezerva/Ø výdaje_teď − rezerva/Ø výdaje_dříve   // v měsících
```
Izoluje vliv **výdajů** — appka nedrží historii rezervy.

### Net Worth Momentum (ADR-135)
```
Δ         = čisté jmění teď − čisté jmění na začátku okna
měsíce    = Δ / Ø měsíční výdaje                       // 70 % složky
zrychlení = (Δ − Δ_předchozí) / Δ_předchozí × 100      // 30 %
```
Ze záporného dřívějšího tempa se zrychlení **nepočítá**.

### Koncentrační riziko (ADR-139)
```
podíl = největší kategorie / Σ výdaje za okno × 100
```
Pod třemi kategoriemi se **neměří**.

### Bonus za úsilí (ADR-140)
```
Ø hodin navíc → 0 h: 0 · 8 h: +5 · 20 h: +10 · 35 h: +15
```
Ze **stavu**, ne ze změny. Nikdy záporný. Neodpovězený měsíc se do průměru
nepočítá.

### Kontrola úplnosti účtenky (ADR-144)
```
rozdíl       = (subtotal ?? printedTotal) − Σ lineTotal
zaokrouhlení = total − subtotal
```
`|rozdíl| ≤ 1 Kč` se nehlásí.

### Částka tagu (FIX-339)
```
tag z položek: částka_tx × (Σ lineTotal s tagem / Σ všechny lineTotal)
ruční tag:     celá částka transakce
```

---

# Session 25 (2026-10-05 až 2026-10-09) · v11.30 → v11.57

> Nové vzorce ze Session 25. Soubor `formulas.md` byl dosud jen v Projektu, od S25 patří do `doc/`.
> Mezi Session 22 a 25 se sem nic nedopisovalo – vzorce S23–S24 jsou v `features.md` a `architecture.md`.

### Sdílené ceny po krajích (ADR-189)
```
uzel = community/ceny/{výrobek}/{kraj}/{měsíc}/{řetězec}
příspěvek ceny c:  n += 1 · s += c · min = min(min, c) · max = max(max, c) · u += 1
                   (jen když otisk h tohoto člověka v uzlu ještě není)
průměr = s / n          // zobrazí se jen když u ≥ 3
„o X víc“ = tvoje poslední cena − průměr nejlevnějšího obchodu v kraji
            (ukáže se jen když tvoje cena > ten průměr × 1,02)
výrobek = čárový kód, jinak název z účtenky + balení
```

### Tvůj podíl v COICOP proti ČSÚ (karta výrobku → Zařazení → COICOP)
```
w     = váha podtřídy ve stálém koši ČSÚ [‰ ze všech výdajů]
základ „z výdajů za oddíl“ (výchozí):
   ČSÚ  = w / w_oddílu × 100                              [%]
   tvůj = útrata za podtřídu z účtenek / útrata za oddíl z účtenek × 100
základ „ze všech výdajů“:
   ČSÚ  = w / 10                                          [%]
   tvůj = útrata za podtřídu z účtenek / všechny výdaje z transakcí × 100
období = 3 / 6 / 12 měsíců | kalendářní rok | vše
rozdíl = round((tvůj − ČSÚ) / ČSÚ × 100)   [% proti průměru; > +25 červeně, < −20 zeleně]
```

### Cena vážené položky (FIX-417)
```
v poli ceny = lineTotal (částka za položku jako na účtence)
cena za kg  = lineTotal / qty      // qty = hmotnost v kg/l
úprava částky nebo váhy → přepočet ceny za kg; součet účtenky = Σ lineTotal
```

### Cena za jednotku (Zdražování podle výrobků, `taxJednotkovaCena`)
```
vážené zboží (unit kg / l):  cena = price (už je za kg / l)
balené:  g  → cena za kus / gramáž × 1000   [Kč/kg]
         ml → cena za kus / objem × 1000    [Kč/l]
         ks → cena za balení / počet kusů   [Kč/ks]
gramáž: Zdražování ji bere z názvu (normQty); Statistika položek a karta výrobku přednostně z pole baleni (od v11.37), jinak z názvu
```

### Ruční nutriční hodnoty – kontroly (v11.43)
```
kcal = round(kJ / 4,184)                      (přepočet z pole kJ)
CHYBY (nejde uložit):
  aspoň energie + 1 živina · nic záporného · energie ≤ 900 kcal · žádná živina > 100 g
  nasycené ≤ tuky (+0,05) · cukry ≤ sacharidy (+0,05)
  tuky + sacharidy + vláknina + bílkoviny + sůl ≤ 101 g
VAROVÁNÍ (uložit jde po potvrzení):
  výpočet = 9 × tuky + 4 × sacharidy + 4 × bílkoviny + 2 × vláknina
  |kcal − výpočet| > max(20, výpočet × 0,15)
```

### Stálé id účtenky (ADR-198)
```
ffIdUctenky(r) = 'rcs' + base36( FNV-1a 32bit( datum | obchod | celkem | addedAt | název:cena,název:cena… ) )
kolize s existujícím id → přípona -2, -3…
```
Stejná účtenka dá na všech zařízeních stejné id.

### Tří-cestné slučování (ADR-195)
```
_ff3(B, L, R):   L == R → L · L == B → R (sloučit na místě) · R == B → L
                 obojí změněno: pole → _ff3Pole · objekt → _ff3 po klíčích · jinak L
_ff3Pole – záznamy s id:
   přidané tady / jinde → zůstanou · v obou → _ff3(b, l, r)
   smazané jinde a tady beze změny → smazat · smazané jinde, ale tady upravené → ponechat
   smazané tady → zůstane smazané
_ff3Pole – texty (ne čísla), fixedLog, importHistory:  multiset (odebrané jinde se odeberou, přidané z obou stran zůstanou)
_ff3Pole – čísla a objekty bez id:  po indexech, jen když mají B, L i R stejnou délku; jinak L
ozvěna:  kanon(R) == kanon(odesláno) → nic
```

### Úložiště dokladů (ADR-193)
```
limit = free 300 · trial/premium 1 000 · admin 100 000 fotek
využito = Σ počet photoKeys (ne počet účtenek) · zbývá = limit − využito
```

---

## Session 27 · další vzorce **(Session 27)**

### Množství a průměr v seznamu položek (v12.08, FIX-491)
```
jednotka položky = l (palivo: tankJePalivo – název paliva a 15–90 Kč/l) | kg / l (it.unit) | ks
jednotka řádku   = jedna jednotka všech nákupů, jinak „kg/ks“ (nesčítá se)
Ø cena           = útrata ÷ množství   [Kč/l, Kč/kg, Kč/ks]   když je jednotka jedna
                 = útrata ÷ počet nákupů [Kč/nák.]           když jsou jednotky různé
```

### 🏪 Trend nákupů po obchodech (v12.07, ADR-243)
```
nákupy = účtenky (bez kopií) + výdaje z notifikací (zNotifikace), které nejsou spojené s účtenkou,
         nejsou převod / přesun / investice; obchod = normalizeStoreName
útrata(obchod, měsíc)   = Σ částek
návštěvy(obchod, měsíc) = počet nákupů
Ø nákup                 = útrata ÷ návštěvy
období: 6 / 12 měsíců končících aktuálním měsícem · kalendářní rok (letos do aktuálního měsíce)
Report: od ledna do vybraného měsíce (max 12)
```

### Monte Carlo v Kalkulačkách (v11.90, ADR-235)
```
2 000 simulací; krok = náhodně vybraný skutečný měsíc (Rezerva, Cena zlozvyku) nebo den nefixních výdajů za 90 dní (Do výplaty)
výsledek = percentily P5, P25, P50, P75, P95; v testech pevný seed
```

### Srovnání ČR – vaše útrata (v12.11, ADR-248)
```
Vy = Σ výdajů (bez přesunů, rozpadů, vyrovnání) v kalendářním roce vybraného měsíce, leden až vybraný měsíc
     ÷ počet měsíců s výdaji v tomto období
```

### Report – nákupy (v12.12, ADR-250)
```
nákup = celá účtenka (bez kopií); 3 největší = podle částky sestupně; 3 nejmenší = z ostatních, vzestupně (bez překryvu)
srovnání = útrata z položek a počet účtenek vybraného vs. minulého měsíce
```

### Věk u narozenin (v12.11, ADR-251)
```
věk dnes = rok dneška − rok − (letošní datum ještě nebylo ? 1 : 0)
„bude“ = rok nejbližšího výskytu − rok        (u svátku se nepočítá)
```

### Převodník měn (v12.11)
```
výsledek = částka × kurz(z) ÷ kurz(do)     kurz = Kč za 1 jednotku, CZK = 1
```


---

# Session 28 (2026-10-26 až 2026-11-06) · v12.13 → v12.38 **(Session 28)**

### Zbývá u půjčky (v12.30, ADR-261)
```
úrok období = zůstatek × roční sazba / 12        (týdně / 52, po 2 týdnech / 26)
jistina splátky = min(splátka − úrok, zůstatek)
Zbývá = kotva zbyvaKeDni − Σ jistin splátek po kotvě ± změny půjčky
```

### RPSN (v12.37, ADR-268, zákon 257/2016 Sb. § 133)
```
(jistina − poplatek za sjednání) = Σ_t (splátka_t + měsíční náklady × 12/p) / (1 + r)^t
RPSN = (1 + r)^p − 1           p = splátek za rok, r řešeno Newtonovou metodou
300 000 Kč, 12 %, 60 m.: bez poplatků 12,7 % · poplatek 3 000 Kč 13,2 % · + 150 Kč měsíčně 14,3 %
```

### Záloha na daň ze mzdy (v12.38, audit bod 11)
```
základ = hrubá zaokrouhlená nahoru na 100 Kč
hranice = 3 × průměrná mzda roku (2026: 3 × 48 967 = 146 901 Kč)
záloha před slevami = ⌈15 % × min(základ, hranice) + 23 % × max(0, základ − hranice)⌉
200 000 Kč → 34 248 Kč (dřív 30 000)
```

### Základ příjmu (v12.31, v12.36, ADR-262)
```
základ = Σ_kategorie Ø(příjmy kategorie za 3 měsíce před) × váha stability   (bez vyrovnání, rodičů splitů, přesunů)
limit kategorie = min(% × základ, Kč strop)
výhled příjmů = min(měsíční šablony + Ø ostatních × váha, max(Ø všech, šablony)) + čtvrtletní / roční šablony v měsíci
```

### Predikce kategorie (v12.36, ADR-266)
```
okno = 12 měsíců před běžícím (běžící se nepočítá)
Ø = Σ výdajů v okně ÷ (konec okna − max(začátek okna, první výdaj v kategorii))
predikce = Ø × sezónní koeficient (+ dárky k narozeninám)
roční pojistka 12 000 Kč → 1 000 Kč měsíčně (dřív 12 000)
```

### Výhled výdajů v Měsíčním reportu (v12.36)
```
vážený průměr = (výdaje měsíce + 2 × Ø 3 měsíců) / 3      bez plateb čtvrtletních / ročních / jednorázových šablon
výhled = vážený průměr + jejich výskyty v příštím měsíci (sablonaCastka v den platby)
```

### Průměrná roční míra inflace (v12.36, ADR-267)
```
ČSÚ: Σ I(t−11 … t) / Σ I(t−23 … t−12) − 1
z meziročních indexů: Ø 12 meziročních měr (vážení cenovou hladinou před rokem – rozdíl v setinách %)
1 bod = 12 měsíců výběru; 13 bodů grafu = 24 měsíců
```

### Rozdělení transakce účtenky (v12.35, ADR-265)
```
skupina = (kategorie položky || kategorie transakce, podkategorie)
skupina_kc = Σ lineTotal (|| cena × množství); skupina ≤ 0 Kč → do největší
část = zaplaceno × skupina_kc / Σ skupin (haléře na 2 místa, zbytek na největší)
cizí měna: amtCZK části = Kč rodiče × podíl
```

### Komunitní průměr kategorie (v12.38, ADR-270)
```
eq = 1 + 0,5 × (dospělí − 1) + 0,5 × děti 14+ + 0,3 × děti 0–13      (OECD, Nastavení)
avgJ = Ø (výdaj ÷ eq) přes přispěvatele, kteří v kategorii utratili
zobrazeno = avgJ × eq prohlížejícího (režim Na osobu: avgJ)
rodina 9 000 Kč (2,1) + jednotlivec 3 000 Kč → 3 643 Kč na jednotku → 7 650 Kč pro domácnost 2,1
```

### Plyn (v12.37, ADR-271)
```
Kč/m³ = Kč/kWh × kWh v 1 m³ (výchozí 10,55, přesně z faktury: objemový koeficient × spalné teplo)
po vyúčtování: Kč/m³ = celkem Kč ÷ spotřeba m³;   ≈ Kč/kWh = Kč/m³ ÷ koeficient
```


---

# Session 28 · dodatek · v12.39 → v12.42 **(Session 28)**

- **Tag v Tagy (v12.42):** tag ruční nebo celého nákupu = celá částka transakce (`txCZK`). Tag položky (zelený druh `it.tag` i modrý `it.tagy`) = `částka transakce × Σ ceny položek s tagem ÷ Σ ceny všech položek`.
- **Sleva položky (v12.42):** `lineTotal = cena × počet − sleva`; původní cena = `lineTotal + sleva`; ušetřeno = Σ `discount`.
- **Úprava rozdělené platby (v12.41):** nová částka rodiče `P`, části `c_i` → `c_i' = ⌊c_i × P / Σc⌋` (v haléřích), zbytek na největší část.
- **Kurz cizí měny (v12.40):** `amtCZK = částka × kurz ČNB ke dni transakce` (lístek `fxRatesForDate`), záložně aktuální kurz; přesun z Doručených v Kč stejným kurzem.

---

# Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69 **(Session 29)**

### Zaplaceno za položku (v12.65, ADR-290)
```
lineAmt = lineTotal                                   když je na účtence
        = cena × počet − min(sleva, cena × počet)     jinak
```

### Příjem měsíce ve Finančním radaru (v12.63, ADR-287)
```
skutečné příjmy měsíce (hlavní zdroj ⭐ + ostatní)
hlavní příjem ještě nepřišel a dnes ≤ očekávaná výplata + 6 dní: max(skutečné, průměr příjmů 3 měsíců)   (stav „odhad“)
po 6 dnech bez výplaty: skutečné (⚠️ výplata nepřišla)
volně utratit = příjem − projekce výdajů
```

### Osobní inflace po měsících (v12.49, ADR-279)
```
index měsíce = Σ (cena_m / poslední známá cena) × váha útraty      (řetězově jako ČSÚ)
nekoupená položka drží cenu · cena > 2,5× nebo < 1/2,5 obvyklé se nepočítá · se známou gramáží cena za kg/l
```

### Co kdyby zdražilo (v12.58, v12.69)
```
ročně navíc = Σ kategorie (průměr dokončených měsíců × 12) × p / 100,   p = 1–30 %
```

### Skutečná hodinová mzda (v12.58)
```
skutečná = (čistá hodinovka × placené hodiny − km tam × 2 × dní × Kč/km) ÷ (placené hodiny + minut tam × 2 × dní / 60)
```

### Cena talíře (v12.58, v12.69)
```
Kč / 1 000 kcal = útrata ÷ kcal × 1 000 · Kč / 100 g bílkovin jen u potravin s ≥ 5 g bílkovin / 100 g
energie: bílkoviny × 4 kcal, tuky × 9 kcal, zbytek = sacharidy a ostatní
cukry / tuky / sůl / vláknina na 1 000 kcal = Σ g ÷ Σ kcal × 1 000
```

### Statistika položek (v12.69, ADR-294)
```
Nákupů = počet řádků · Ks = Σ množství (nevážené) · Ø cena/ks = průměr (částka ÷ množství)
```

---

# Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav) **(Session 30)**

### Predikce (v12.76, `getHistAvg`)
- Pravidelná = výskyt každý měsíc od prvního, ≥ 2 měsíce, mezer ≤ ⌊n/6⌋. Pevná = ≥ 75 % měsíců v ±10 % mediánu → výdaj = poslední měsíc (nebo medián), sezónnost 0.
- Občasná = součet ÷ měsíce od první transakce účtu (max 12). Příklad: kominík 1 500 Kč, sleduješ 10 měsíců → 150 Kč/měs.
- Kategorie = Σ podkategorií + `_bezPodkat`.

### Rozpočtové zdraví (v12.82)
- Šířka baru = útrata / plán × 100 (max 100); barva = skóre. „X % příjmu“ = útrata / základ příjmu.

### Souhrn výdajů (v12.83)
- Změna / predikce: základ < 100 Kč nebo |změna| ≥ 300 % → `±rozdíl` v základní měně, jinak %.

### Výživa (v12.81–v12.87)
- Pokrytí = útrata za jídlo se známými živinami i množstvím ÷ útrata za jídlo (COICOP 01 + 02.1). Bez odhadu celku.
- Množství: vážené = kg × 1000; balené = gramáž × kusy; jinak obvyklá váha kusu × kusy. Vejce: kusy z názvu (jinak ≥ 15 Kč = 10 ks, jinak 1) × S 48 / M 58 / L 68 / XL 78 g.
- Živina = hodnota/100 g × g × jedlý podíl (NutriDatabáze). kJ = kcal × 4,184 (nebo kJ z obalu).
- Dny pro dospělého = kcal ÷ 2 000; cukr ÷ 90 g, sůl ÷ 6 g (referenční příjem EU).
- Ultrazpracované = útrata NOVA 4 ÷ útrata se známou NOVA; „známá u X %“ = útrata se známou NOVA ÷ útrata za jídlo.

### Do výplaty (v12.94) **(Session 30)**
- Volné = příjem cyklu − utraceno v cyklu − známé platby do výplaty − odloženo + schodek.
- Odloženo = Σ výdajových nohou přesunů z volné peněženky (účet, hotovost, bez typu) jinam (spořák, investice, kreditka, 🎯 cíl, kategorie přesunů) − Σ příjmových nohou z nich zpět.
- Schodek: pro až 6 minulých cyklů (od nejstaršího s příjmem) `run = min(0, run + (příjem − výdaje − odloženo))`.
- Denní limit = max(0, Volné − nedotknutelná rezerva) ÷ zbývající dny; projekce = Volné − flexibilní tempo × zbývající dny.
- Upozornění 💳, když Σ zůstatků účtů a hotovosti (se zadaným zůstatkem) < Volné − 100 Kč.

### Podezřelé – podobná částka (v12.93–v12.94) **(Session 30)**
- rel = |a − b| ÷ max(a, b) × 100; podmínka rel ≤ 2, |a − b| ≤ 150 Kč, den ±1, stejná kategorie.
- Skóre = max(0,5; 0,95 − rel ÷ 10 − 0,1 × vedlejší den); podkategorie jiná −0,15 (min. 0,3), stejná +0,05 (max. 1).

### Kreditka (v12.95) **(Session 30)**
- Poplatek = čerpání × `poplatekPct` ÷ 100 (zaokrouhleno na haléře), datum čerpání.
- Čerpání = každý odtok z karty (přesun ven, platba, poplatek) + záporný počáteční zůstatek; splátky (přítok) umořují nejstarší (FIFO). Lhůta = datum čerpání + `splatnostDni`. Nejbližší = nejdřívější lhůta, částka = zbytek všech čerpání s touto lhůtou.
- Vyčerpáno = max(0, −zůstatek karty); volné = limit − vyčerpáno.

### Zaplaceno více způsoby (v12.95) **(Session 30)**
- Podíl hlavní peněženky = částka − Σ dalších plateb (min. 0); další peněženka = její částka. Do statistik jde transakce jednou celá.
