# Plán · Session 30 (web FinanceFlow)

> Připraveno na konci Session 29 (2026-11-23). Výchozí stav: **v12.69** (Milan nahrává sám; ověřit, že GitHub `dev` = v12.69). Worker v12.63, pravidla DB v12.61 – nasazeno. Testy 246 sad + `smoke.js` + `check_tdz` + pravidla (154).
> Pracovní jazyk čeština, odpovědi krátce (Milan čte na telefonu), u každé změny cesta v appce. Číslo další verze: **v12.70**.

## 0 · Na začátku ✅
1. Přečíst `doc/CLAUDE.md` (sekce Session 29), `doc/Summary_s29.md`, tento plán, `doc/todo.md` od „Dodatek Session 29“.
2. Ověřit GitHub `dev` (`git fetch`, `git diff`). **Nepushovat.**
3. Projekt: `claude/AUDIT-vypocty-S29.md`, `claude/BEZPECNOST-S29.md`, `claude/MAPA-karet-S29.md`; plátno „Deník – koncept přepracované knihy“ (artboardy 8–14).

## 1 · Kontrola v12.67–v12.69 na skutečných datech (Milan)
- Transakce → 🔍 Filtr: kategorie „❔ ?“ a podkategorie bez kategorie.
- Finanční radar → Do výplaty (5 stejných karet), Měsíc → Den po dni (vyšší graf).
- Kalendář → Výplatnice → Historie → měsíc (tabulka nahoře, rozpis „kód text …… částka“).
- Deník na PC: zavřené desky, dvoustrana, kalendář v Měsíci, Útraty a zápisky na papíře, Vyhodnocení, Kronika po kapitolách.
- Účtenky → 📐 Statistika položek (Nákupů × Ks), DNA nákupu → Živiny → 🍽️ Cena talíře (nové bloky a srovnání).
- Grafy → Obchody a graf 12 měsíců u druhu zboží na PC (poloviční výška).
- Kalkulačky: dlaždice, posuvník u Co kdyby zdražilo, graf u Skutečné hodinové mzdy.

## 2 · Deník – 3. část konceptu (TODO-395)
- **Poznámky:** 2 stránky + lístečky (místo Volné stránky).
- **Mise a razítka na stránkách:** ⭐ úkol v Úkolníčku jako mise, „SPLACENO“ u dluhu v Dlužníčku, razítko při splnění.
- **Sbírka razítek** (v Kronice) a **vlastní mise s odměnou**.
- Na PC dvoustrana: přidáním listu se změní dvojice stránek – zkontrolovat pořadí a lichý počet (poslední „konec knihy“).
- Drobnosti z S29: vlepená účtenka otevře přímo tu účtenku; na Nočním papíru jsou původní karty pořád pergamenové.

## 3 · Otevřené body auditu a bezpečnosti
- TODO-378 · čtyři „míry spoření“ (Milan to chce nejdřív pochopit – vysvětlit na příkladu).
- TODO-379 · repo (audit bod 24).
- TODO-390 · Vozidla – Čistý náklad Kč/km (V1) a LPG + benzín (V3).
- Stripe × body za doporučení (B10, `premiumUntil` může přepsat Stripe).
- Bonus za partnera (`PARTNER_BONUS_PTS`) nikdy nefungoval – zrušit, nebo přes worker.
- Firebase konzole: je vypnuté anonymní přihlášení? Je zapnutý App Check?

## 4 · Backlog (Milan rozhodne pořadí)
TODO-391 sdílená stránka s partnerem · TODO-392 cena v hodinách práce v Reportu · TODO-393 Můj košík podle obchodů · TODO-394 Dobrá cena u regálu · TODO-375 zkratka vs. vlastní název, vybledlá účtenka · TODO-376 úpravy, které se nepropisují · TODO-382 doplnění zápisů ze šablon · TODO-384 přesun do investic a zůstatek · TODO-387 peněženka se zůstatkem ke dni · TODO-388 editor účtenky – zbytek · TODO-389 Tracker × finance · TODO-361 revize kategorií · TODO-362 Inbox · TODO-363/364 Google Play a `legal.html`.

## 5 · Moje návrhy
- **Statistika položek → klik na řádek ukáže jednotlivé nákupy** (datum, obchod, počet, cena) – aby šlo číslo jako „707 Kč za rohlíky“ hned ověřit. Dnes klik otevře jen kartu z Mapy položek, a to jen u spárovaných.
- **Audit výšky grafů na PC v celé appce** – v12.69 opravila dva grafy; další SVG s `width="100%"` (Měsíční report, Vozidla, Témata, Rodinný souhrn) projít stejně.
- **NutriDatabáze: vlastní pár pro konkrétní výrobek** (nabídnuto v12.63, bez rozhodnutí).
- **Cena talíře:** vývoj ceny 1 000 kcal po měsících (vlastní „inflace jídla“).
- **Kalkulačky z „Chystá se“:** finanční nezávislost, hypotéka vs. nájem, auto vlastní vs. leasing, penzijko a DIP, inflace úspor.
- **Mapa karet (`claude/MAPA-karet-S29.md`):** jeden odhad příjmu a jedny „moje výdaje“ pro celou appku – Radar už jede přes `radarPrijemMesice`, Příští měsíc a Predikce zatím ne.

## 6 · Otázky na Milana
1. ✅ **Osa života** (S30: Milan – nechat současnou, TODO-396 uzavřeno)**:** koncept měnil jen vzhled (vodorovná osa s etapami, plány čárkovaně, červená čára „dnes“), funkce stejná. Chceš ho, nebo nechat současnou?
2. ✅ **Kalkulačky** (S30: samostatné okno, hotovo v12.80)**:** dlaždice se rozbalí přes celou šířku pod sebou. Stačí to, nebo chceš kalkulačku otevřít v samostatném okně?
3. **Mise:** jaká odměna za vlastní misi – razítko, body za doporučení, nebo jen záznam?
4. **Bonus za partnera:** zrušit, nebo udělat přes worker?
5. **Stripe × body:** řešit hned, nebo až se to stane?
6. **TODO-390:** jak má Čistý náklad Kč/km počítat (jen tankování od prvního zápisu tachometru?)
7. ✅ **Samostatný Finanční deník** (S30: nový projekt; tady se upravuje stávající Deník) (nová appka): kdy začít a co z FinanceFlow převzít?
8. ✅ částečně **Cena talíře** (S30: 🥗 Výživa má Na den a Vystačí dospělým, Cena talíře jen za měsíc; přepočet podle složení domácnosti ne)**:** chceš i přepočet na osobu a den (kcal, bílkoviny) podle složení domácnosti?

---

## Stav Session 30 (průběžně, 2026-11-28 · v12.87) **(Session 30)**
- ✅ Hotovo mimo plán: editor účtenky a import z Excelu (v12.70–v12.74), megagraf (v12.75), predikce (v12.76), sjednocení obchodů (v12.77–v12.79), drobnosti (v12.80), 🥗 Výživa fáze 1–4 + vejce / káva / čaj (v12.81, v12.84–v12.87), report a témata a aktiva (v12.82–v12.83), kotva měsíce (v12.85). Přehled `doc/Summary_s30.md`.
- ⏸ Z plánu zatím neřešeno: oddíl 1 (Milanova kontrola v12.67–v12.69), 2 (Deník 3. část, TODO-395), 3 (audit a bezpečnost), 4 (backlog), 5 (návrhy), otázky 3–6.
- Nové úkoly TODO-400–408 v `doc/todo.md`.



---

## Stav na konci Session 30 (2026-12-04 · v12.95) **(Session 30)**
- ✅ Hotovo navíc (v12.89–v12.95): Nečekaný výdaj, akce z regálu a rozpětí cen, angličtina, Google Play (deklarace, `legal.html`, Nižší sazba místo `lepsi-uver.html`), Podezřelé se semaforem, Do výplaty se schodkem a odloženými penězi, Peněženky a karty (benefitní karta, platba více způsoby, kreditka), spoření pro děti. Přehled `doc/Summary_s30.md` → Dodatek.
- ⏸ Z tohoto plánu neřešeno: oddíl 1 (kontrola v12.67–v12.69), 2 (Deník 3. část), 3 (audit a bezpečnost), 4 (backlog), 5 (návrhy), **otázky 3–6** – přeneseno do `doc/PLAN-SESSION-31.md` (oddíl 4, otázky 7–12).
