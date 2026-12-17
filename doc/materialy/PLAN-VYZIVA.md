# PLÁN – 🥗 Výživa (Analýza účtenek) a Složení výrobků

> Založeno: S30 · 2026-11-26 · stav: **schváleno k realizaci (fáze 1–3), fáze 4–6 návrh**
> Navazuje na: v12.47 (🥕 NutriDatabáze), v12.58 / v12.69 (🍽️ Cena talíře), 🥗 Živiny v nákupu (Učení),
> v12.80 (stav aplikace v době sepsání).
> Zásada od Milana: **karta nesmí být přeplácaná** – čísla nahoře, detail až na rozkliknutí / přepínačem.

---

## Rozhodnutí (Milan, S30)

| # | Otázka | Rozhodnutí |
|---|---|---|
| 1 | Kde budou výživové údaje | **Nová záložka „🥗 Výživa“** v Analýze účtenek. Z 🧠 Učení odchází 🥗 Živiny v nákupu i 🍽️ Cena talíře. |
| 2 | Období | **Jen zvolený měsíc** – žádných 90 dní, žádný přepínač. |
| 3 | Kcal jedné účtenky | Blok **„🥗 Co je v tomhle nákupu“ u účtenky** (editor účtenky). Značka v Historii **ne**. |
| 4 | Seznam nákupů měsíce | Ano – v záložce Výživa („Nákupy měsíce“), klepnutím otevře účtenku. |
| 5 | Rozpad podle skupin potravin | **Hned** (fáze 1), s přepínačem živin. |
| 6 | Odhad celku podle pokrytí („skutečně spíš X kcal“) | **Ne.** Jen přiznat pokrytí u čísla. |
| 7 | Položka bez známé hmotnosti | **Obvyklá váha kusu** podle obecného názvu (jen když hmotnost neznáme). |
| 8 | Energie | Vždy **obě jednotky: kJ i kcal** (1 kcal = 4,184 kJ, dopočet – nic se nestahuje). Platí i pro kartu výrobku. |
| 9 | Nebalené potraviny | Místo 📷 ikona **🥕** (NutriDatabáze). Balené pečivo s kódem má 📷 dál. |
| 10 | Skok stránky při změně měsíce | Opravit **na všech stránkách** (šipky ‹ › měsíce). |
| 11 | Složení (éčka, palmový olej, glukózo-fruktózový sirup, guma, řepkový olej…) | **Později**, po kouscích (fáze 4–6). Zdroj primárně **Open Food Facts** (čtení zdarma), doplňkově **fotka složení z etikety**. |
| 12 | Hodnocení éček | Milan dodá **tabulku škodlivosti**; problematické složky označit, případně **body podle závažnosti** – zatím návrh. |

---

## Co v aplikaci už je (výchozí stav v12.80)

| Co | Kde v kódu | Poznámka |
|---|---|---|
| Živiny za měsíc (kcal, tuky, nasycené, cukry, sůl, bílkoviny, vláknina; měsíc / den / na 100 g + semafor FSA, Nutri-Score pruh, top cukry / sůl) | `receipts.js` → `dnaZivinyData()`, `dnaZivinyHTML()`, `DNA_ZIVINY` | dnes v 🧠 Učení pod Nákupní DNA, vykresluje se asynchronně (`#dnaZiviny`) |
| Cena talíře (Kč / 1 000 kcal, Kč / 100 g bílkovin, složení energie, odkud cukry…, srovnání 2 potravin) | `chytre.js` → `chytreTalir()`, `chytreTalirHTML()`, `chytreTalirPolozky()` | **90 dní** (`Date.now() - 90 * 864e5`) – změní se na zvolený měsíc |
| Množství položky | `receipts.js` → `dnaMnozstvi(it)` = gramáž × počet kusů (8 × Rohlík 43g = 344 g), vážené = kg × 1000 | bez gramáže → `null` → položka se nepočítá (snižuje pokrytí) |
| Gramáž | `receipts.js` → `gramazPolozky(it)`: ruční balení → karta výrobku (EAN) → název z účtenky | |
| Živiny nebalených | `nutri.js` → `nutriProPolozku(it)`, `nutriProTax()`, `nutriBezKodu()` (bez kódu / kód obchodu 2…) | NutriDatabáze ÚZEI, jen R2 / worker |
| Karta výrobku | `receipts.js` ~ř. 3890–4060 (Mapa položek → výrobek: Nutri-Score, NOVA, „X éček“, složení, alergeny, Živiny) | energie jen kcal |
| Data z Open Food Facts | `cloudflare-worker/worker.js` → `eanNormalizuj()` | už stahuje: `nova_group`, `ingredients_text(_cs)`, `additives_tags` (jen kódy E), `allergens_tags`, `labels_tags` (vč. „bez palmového oleje“), `nutriments` (bere jen `energy-kcal_100g`) |
| Skener – karta výrobku | `ean-sken.js` ~ř. 689 (NOVA štítek) | |

**Pokrytí útraty** = podíl útraty za jídlo a pití (Kč), u kterého appka zná živiny **i** množství. Položky bez nich se nepočítají (nejsou nula) – součty jsou proto nižší než skutečnost. Číslo pokrytí je vždy vidět u součtu.

---

## Fáze 1 – Záložka 🥗 Výživa (jedna verze)

Cesta: **🧾 Analýza účtenek → 🥗 Výživa** (nové tlačítko v řadě záložek, za 📐 Statistika položek). Řídí se měsícem v hlavičce.

Pořadí karet (shora):

1. **Souhrn měsíce** – 4 dlaždice: *Nakoupeno* (kJ / kcal), *Na den*, *Vystačí* (≈ počet dospělých při 2 000 kcal/den), *Pokrytí útraty* (%).
   Text u čísla: „známe u 78 % útraty za jídlo“. **Žádný dopočet celku** (rozhodnutí 6).
2. **Živiny měsíce** – dnešní tabulka z Živin v nákupu (7 řádků: Energie *kJ / kcal*, Tuky, z toho nasycené, Cukry, Sůl, Bílkoviny, Vláknina; sloupce Měsíc / Den / Na 100 g + semafor), Nutri-Score pruh, nejvíc cukru / soli.
3. **Podle skupin potravin** – přepínač **Energie | Tuky | Nasycené | Cukry | Sůl | Bílkoviny | Vláknina** (jako „Odkud to v košíku je“ v Ceně talíře). Řádek = skupina (pečivo, mléčné, maso a uzeniny, sladkosti, nápoje, ovoce a zelenina, trvanlivé…), pruh = podíl skupiny na vybrané živině, vpravo hodnota v g / kcal. Skupiny podle taxonomie (`oblastId` / `podId`), ne podle kategorie účtu.
   Na telefonu: jen název + pruh + hodnota (žádných 7 sloupců).
4. **Nákupy měsíce** – řádek = účtenka: datum, obchod (sjednocený název), kcal, cukr, Kč / 1 000 kcal, pokrytí. Řazení podle data; klepnutí otevře účtenku (✎ editor s blokem z fáze 2). Účtenky bez jídla se nevypisují.
5. **Cena talíře** – současný obsah (Kč / 1 000 kcal, Kč / 100 g bílkovin, složení energie, na 1 000 kcal, odkud to je, nejlevnější bílkoviny, srovnání 2 potravin) **za zvolený měsíc**. Málo dat → prázdný stav s vysvětlením, co doplnit (SKILL 22), žádný návrat na 90 dní.

Současně:
- **Odebrat** 🥗 Živiny v nákupu a 🍽️ Cena talíře z 🧠 Učení (místo nich odkaz „Přesunuto do 🥗 Výživa“ na 1–2 verze).
- **Průvodce aplikací / Nápověda**: přepsat cesty (`pruvodce.js`, `napoveda.html`).
- Výpočty zůstávají čisté funkce (testovatelné bez DOM): `dnaZivinyData`, `chytreTalir`, nově `vyzivaSkupiny()`, `vyzivaNakupy()`.

## Fáze 2 – Blok „🥗 Co je v tomhle nákupu“ u účtenky

Cesta: **🧾 Analýza účtenek → 🗂 Historie → ✎ účtenka** (i nová účtenka po skenu), pod součtem, **sbalený** (rozklik).
- Celkem: Energie kJ / kcal, tuky, nasycené, cukry, sůl, bílkoviny, vláknina.
- Přepočet: „≈ X dní pro 1 dospělého (2 000 kcal)“; cukr / sůl proti referenčnímu příjmu EU (90 g cukru, 6 g soli denně) – „cukr = 6 dní doporučené dávky“.
- 3 položky s nejvíc cukru / soli / tuku (jen ty, ne seznam všeho).
- Pokrytí této účtenky (% útraty za jídlo se známými živinami).
- Stejný výpočet jako fáze 1 (jedna funkce pro účtenku i měsíc – součty musí sedět).

## Fáze 3 – Drobnosti napříč

1. **kJ + kcal všude**: karta výrobku (Mapa položek), skener, Výživa, blok u účtenky. Formát „1 470 kJ / 351 kcal“. Dopočet ×4,184; když OFF má `energy-kj_100g`, vzít to (worker přidá pole `kj`, starší cache dopočet).
2. **🥕 místo 📷 u nebalených** (editor účtenky): položka bez kódu, taxonomie ji řadí mezi nebalené (pečivo, ovoce, zelenina, vážené maso / sýr / lahůdky) a `nutriProPolozku()` vrací hodnoty → ikona 🥕 s titulkem „živiny z NutriDatabáze“. Fotka kódu zůstává dostupná v detailu položky (balený toustový chléb kód má). Tyto položky se nepočítají jako „chybí kód“ v přehledech pokrytí kódů.
3. **Obvyklá váha kusu** (rozhodnutí 7): tabulka `obvyklaVaha` podle obecného názvu z taxonomie (rohlík 43 g, houska 60 g, kobliha 70 g, banán 120 g, …) – použije se **jen když** `gramazPolozky()` nic nevrátí. Uživatel ji přepíše v Mapě položek → výrobek → Balení (ruční má přednost). Ve výpočtu označit zdroj („obvyklá váha“), aby šlo dohledat.
4. **Skok stránky při změně měsíce** (všechny stránky): `changeMonth()` (`helpers.js`) si před překreslením zapamatuje kotvu (první viditelná karta + její odsazení od horního okraje) a po `forceRender()` i po asynchronním dokreslení karet (Živiny, Cena talíře, grafy) ji vrátí na místo. Asynchronní karty dostanou rezervovanou minimální výšku (žádné poskakování).

---

## Fáze 4–6 – Složení výrobků (NÁVRH, po kouscích)

Cíl: u naskenovaných výrobků ukázat **míru zpracování** a **problematické složky** – stručně, bez přeplácání.

### Zdroje dat
- **a) Open Food Facts (primárně, čtení zdarma)** – worker už stahuje složení, éčka a NOVA. Doplnit:
  - `ingredients_analysis_tags` → palmový olej (obsahuje / může obsahovat / neobsahuje), vegan / vegetarián,
  - `ingredients_tags` (normalizované složky, např. `en:glucose-fructose-syrup`, `en:rapeseed-oil`, `en:guar-gum`) – podle nich se hledají problematické složky spolehlivěji než v textu,
  - `additives_tags` zůstává (kódy E) – názvy a hodnocení z vlastní tabulky.
- **b) Fotka složení z etikety (doplňkově)** – jen když OFF složení nemá. Stejný tok jako 📸 fotka tabulky živin (AI přečte text → osobní karta výrobku). Návrh na doplnění do OFF neřešíme.
- Nebalené (NutriDatabáze) složení nemají – sekce se u nich nezobrazí.

### Zobrazení (karta výrobku a Výživa) – stručně
- **NOVA 1–4 jako pruh s ukazatelem** (jeden řádek): nezpracované → kulinářská surovina → zpracované → ultrazpracované.
- **Éčka**: počet + barevná tečka podle závažnosti z Milanovy tabulky; seznam s názvy až na rozkliknutí.
- **Problematické složky**: jen výpis těch, které jsou na seznamu (palmový olej, glukózo-fruktózový sirup, …), ne celé složení. Celé složení zůstává sbalené jako dnes.
- **Volitelně body závažnosti**: součet bodů za éčka + složky → jedno číslo / štítek. Pravidla až podle tabulky.
- **Ve Výživě (měsíc)**: jeden řádek souhrnu – „ultrazpracované (NOVA 4) 41 % útraty · palmový olej v 6 výrobcích · nejčastější éčko E322“ – a detail na rozkliknutí.

### Co bude potřeba od Milana
1. **Tabulka škodlivosti éček**: kód, název, závažnost (např. 0 bez obav / 1 opatrně / 2 vyhnout se), krátká poznámka, zdroj.
2. **Seznam problematických složek** (start: palmový olej, glukózo-fruktózový sirup, guma, řepkový olej, …) – u každé proč a jak závažné.
3. Rozhodnutí, jestli body (skóre) nebo jen označení.

### Rozdělení
- **Fáze 4** – worker: `ingredients_analysis_tags`, `ingredients_tags`, `kj`; karta výrobku: NOVA pruh. (Starší cache výrobků se obnoví při dalším otevření / skenu.)
- **Fáze 5** – tabulka éček + problematické složky (data v `data/`, verze `?v=`), označení na kartě výrobku a ve skeneru.
- **Fáze 6** – souhrn ve Výživě, případně body závažnosti; fotka složení z etikety.

---

## Testy (pro každou fázi)
- Čisté výpočty: `vyzivaSkupiny`, `vyzivaNakupy`, součet bloku účtenky = podíl účtenky na měsíci, obvyklá váha jen bez známé hmotnosti, kJ = kcal × 4,184.
- Negativní kontroly: účtenka mimo měsíc se nepočítá; položka s vlastní gramáží nepoužije obvyklou váhu; kód obchodu 2… = nebalené.
- Tvar UI: záložka Výživa existuje, Učení už živiny nemá, 🥕 místo 📷 jen u nebalených s hodnotami, kotva při změně měsíce.
