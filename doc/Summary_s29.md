# Session 29 · FinanceFlow · shrnutí

> 2026-11-12 až 2026-11-23 · appka **v12.43 → v12.69** (27 verzí) · worker **v12.63** (nasazeno) · pravidla DB **v12.61** (nasazeno) · `firebase.json` s `microphone=(self)` (potvrzeno k nasazení)
> **58 JS modulů** · testy: 246 sad `tools/smoke_*` + `smoke.js` + `check_tdz` + test pravidel (154 případů), vše prochází.
> Ze session se nepushuje: Milan nahrává sám ze složek `outputs/vX.YY/` (soubory jednotlivě, ne zip).

---

## Co přibylo

| Oblast | Verze | Hlavní body |
|---|---|---|
| ✅ **🧾 Editor účtenky** | v12.43 | Doladění podle D1/D2: rámeček položky, sleva čitelně (−%), čísla bez šipek, PC na dva řádky. 🔗 Propojit už při zápisu (TODO-385), 🔁 Opakovaná platba u běžné transakce (TODO-386). |
| ✅ **🔁 Šablony** | v12.44 | Automatický zápis i u týdenní, čtvrtletní a roční šablony, bez zpětného doplňování a duplicit. |
| ✅ **🧭 Průvodce aplikací** | v12.45–v12.46 | 8 oddílů, 33 kapitol, karta Začínáme na Dashboardu, oprava zamrznutí Vozidel a Energií. |
| ✅ **🥕 NutriDatabáze** | v12.47, v12.63 | Živiny nebalených potravin (ÚZEI 11.26), párovací tabulka, admin, upřesnění podle názvu z účtenky (worker `/nutri-upresni`). Data jen v R2, nikdy v repu. |
| ✅ **📍 Tracker** | v12.48, v12.50 | Jak často něco děláš – čára dnů, koule Dnes, detail s kalendářem a grafy. |
| ✅ **🧮 Audit výpočtů S29** | v12.49 | Inflace (měsíční řetězový index, podezřelá cena, shrinkflace, přepínač akcí), AI rádce (A1–A6), Komunita (K1–K3), Finanční obraz. Zpráva `claude/AUDIT-vypocty-S29.md`. |
| ✅ **🎯 Finanční radar** | v12.50, v12.62–v12.63, v12.67 | Do výplaty se stavem a grafem den po dni; jeden příjem pro celou stránku (`radarPrijemMesice`), čekání na výplatu 6 dní, ⭐ hlavní zdroj, druhá čára „vč. ostatních“, ostrý graf, 5 stejných karet, graf ×1,5. |
| ✅ **📋 Predikce × skutečnost** | v12.51–v12.52 | Tabulka po kategoriích a podkategoriích v Deníku i Reportu, živý přepočet. Deník pro všechny. |
| ✅ **📷 Skener čárových kódů** | v12.53, v12.63 | Výběr kamery s ostřením, zvýraznění, ZXing, ruční zadání, číslice pod čarami přes Tesseract v telefonu. |
| ✅ **📅 Příští měsíc / Komunita / Tagy** | v12.54 | Váha stability, Od výplaty k výplatě, průměr 12 měsíců proti ČSÚ, víceslovné tagy, druh na kartě výrobku. |
| ✅ **📖 Deník jako kniha** | v12.55–v12.57, v12.64, v12.67–v12.69 | Listy, úkolníček, dlužníček, vybarvování, obálky, tisk A5, zámek, Týden, teploměr, Roční ohlédnutí; nový koncept: zavřené desky s PINem, záložky po straně, listování za prstem, dvoustrana na PC se stejnou výškou stránek, kalendář na listu Měsíc, list Útraty a zápisky, Vyhodnocení se Stálo to za to, Kronika po kapitolách. |
| ✅ **🧠 Chytré pohledy** | v12.58–v12.59, v12.69 | Skutečné slevy, Co kdyby zdražilo (posuvník 1–30 % + graf), Cena talíře (živiny, srovnání potravin), Skutečná hodinová mzda (graf). Kalkulačky jako rozklikávací dlaždice. |
| ✅ **🛡️ Bezpečnost** | v12.60–v12.61 | B1–B10 z kontroly S29 (zpráva `claude/BEZPECNOST-S29.md`). |
| ✅ **🗺️ Item Tagy, Report, Kalendář** | v12.62 | Automatické potvrzení zelených štítků, příplatek za odpolední, hodnocení útrat po položkách, povinné platby se nehodnotí. |
| ✅ **🧾 Sleva v položce** | v12.65 | `lineAmt`: cena × počet − sleva i bez řádkové částky (horký nápoj 2 × 5 − 10). |
| ✅ **⚠️ Duplikáty a swipe** | v12.66 | Smaže se vždy přebytečná kopie, jasné hlášky SMAŽE SE / ZŮSTANE, swipe → Upravit u všech upravitelných transakcí. |
| ✅ **🔍 Filtry, Výplatnice, Statistika položek, grafy** | v12.67, v12.69 | Filtr „?“ a podkategorie bez kategorie; kompaktní výplatnice v Historii; Nákupů × Ks; grafy na PC poloviční výška. |

## Vysvětleno Milanovi (bez změny kódu)
- **COICOP ~6 600 Kč bez přiřazení:** záporná výplata −33 000 Kč v kategorii „?“ se odečetla od skutečného součtu (~39 600 Kč).
- **„707 Kč za 28 rohlíků“:** sloupec Ks byl počet řádků účtenek (28 nákupů), ne kusů – 707 Kč ÷ 3,29 Kč ≈ 215 rohlíků. Opraveno ve v12.69.
- **Mikrofon v Deníku:** `firebase.json` měl `microphone=()`; změněno na `(self)`.
- **Dva dialogy u duplikátů:** který kdy použít (pak přepsáno ve v12.66).

## Na co si dát pozor (nové poznatky S29)
- **Testy, které vyřezávají jednu funkci:** nové volání jiné funkce chránit `typeof X === 'function'`, jinak padnou staré testy.
- **Soukromý hook:** na `js/admin.js` a část `worker.js` nejde Bash – číst Read s offsetem, měnit Edit, kopírovat samostatným `cp`.
- **Negativní kontrola:** každý nový smoke test spustit i na předchozí verzi (soubory z `outputs/`, jinak `git show HEAD:`).
- **Sloupec „Ks“ ≠ počet řádků** – pojmenovat přesně to, co se sčítá (SKILL 108 v praxi).
- **SVG `width:100%` bez omezení výšky roste na PC do obřích rozměrů** – na širokém displeji širší viewBox.

## Nasazení
- Pravidla v12.61 a worker v12.63 jsou nasazené. `firebase.json` (mikrofon) potvrzen.
- v12.64–v12.69: jen GitHub (pravidla ani worker se neměnily).

## Otevřené – viz `doc/PLAN-SESSION-30.md`
