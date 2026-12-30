# Otevřené úkoly FinanceFlow

> **Jediný aktuální přehled.** Stav k 2026-12-29 (Session 31, v13.31). Technické podrobnosti hledej v `todo.md` podle čísla.
> Co tu není, je hotové, zrušené nebo nahrazené. Staré sekce `todo.md` (před Session 30) jsou archiv.
> Při dokončení úkolu odstavec smazat a v `todo.md` označit ✅.

U každého úkolu: **jak je to dnes → co by se změnilo**, případně co je k tomu potřeba.

---

## 1. Na řadě (schváleno Milanem)

**TODO-375 · Vybledlá účtenka**
Z vybledlé účtenky přečte AI zkratku špatně („JOG.BOR0VK.15OG“) a založí se nový výrobek. Rozhodnuto 29. 12.: aplikace se zeptá „Není to JOG.BOROVK.150G?“, nic nespojí sama, a když je nejasných zkratek víc, upozorní, že je účtenka špatně čitelná (vyfotit znovu). Oprava se zapamatuje.

**Widget nákupního seznamu**
Hotový v kódu (Inbox 0.2.0, web v13.24). Zbývá vyzkoušet na skutečném telefonu, jestli odškrtnutí na ploše dorazí do aplikace.

**Kalkulačky – historické srovnání**
Kolik byla průměrná mzda, důchod a ceny základních věcí dřív a dnes (např. dědův důchod kolem roku 1991). Data z ČSÚ a MPSV.

**TODO-429 + 430 · Cena talíře**
Rozhodnuto 29. 12.: vývoj ceny 1 000 kcal po měsících (vlastní „inflace jídla“) patří sem.
Dnes karta ukazuje jídlo za celou domácnost a měsíc. Nově i přepočet: kolik Kč, kcal a bílkovin vychází na jednoho člověka a den.

---

## 2. Čeká na tvoje rozhodnutí

**Legal – 14 dní na odstoupení**
Věta o nevracení peněz platí (Milan 28. 12.). U prvního nákupu má ale spotřebitel ze zákona 14 dní na odstoupení. Chybí poučení při nákupu a souhlas se zahájením hned. Znění má potvrdit právník.

**Cizí peníze („Platím za někoho“)**
Platba za ženu nebo kolegu, kterou ti vrátí. Milan: „ještě probereme“. Nestavět, dokud neřekne.

**Objednávky z e-shopů**
Fakturu v PDF (Alza…) nasdílíš z e-mailu do FinanceFlow a ta z ní udělá účtenku s položkami. Dnes výběr souboru PDF nabízí, ale nezpracuje ho.

**TODO-378 · Míra spoření**
Čtyři místa v aplikaci počítají „míru spoření“ čtyřmi způsoby, takže čísla nesedí. Návrh: všude jen dvě jasně pojmenovaná čísla – „Zbylo z příjmu“ (příjmy − výdaje) a „Aktivně odloženo“ (co jsi opravdu poslal na spoření). Milan promýšlí.

**TODO-411 · Sesouhlasit s bankou**
Zadáš skutečný zůstatek z banky. Aplikace ukáže rozdíl a kde nejspíš vznikl: dvakrát zapsaná platba, výběr z bankomatu zapsaný jako výdaj, přesun bez druhé strany.

**TODO-412 · Plánovaný výdaj**
Víš, že koupíš pneumatiky, ale nevíš kdy a za kolik. Zapíšeš odhad a aplikace s ním počítá v predikci, dokud ho nenahradíš skutečnou platbou. Milan promýšlí.

**TODO-426 · Kolik jsem ušetřil**
Karta sečte slevy z účtenek a rozdíl proti tvým obvyklým cenám.

**TODO-404 · Telefon mlčí**
Když z telefonu několik dní nepřijde žádná platba, aplikace na to upozorní (Inbox mohl přestat běžet). Otázka: po kolika dnech?

**TODO-428 · Kreditka**
Ověřit výpočet splatnosti a úroku na skutečném výpisu. Potřebuju fotku výpisu (číslo karty zakryj).

**TODO-415 · NutriDatabáze**
Admin → 🥕 NutriDatabáze → Ke kontrole → „Potvrdit všechny návrhy“ (od v13.31). Pak v záložce Bez napojení potvrdit croissant, koblihu, koláč a další pečivo (návrhy se nabídnou samy) a granátové jablko.

**TODO-361 · Revize kategorií a ☕ Sledovaná témata**
Téma jde napříč kategoriemi: káva z obchodu, kavárny i benzínky v jednom součtu. Potřebuju tvůj `categories.json`.

**TODO-400 · Tabulka éček**
U výrobku vysvětlí přídatné látky z obalu a jejich závažnost. Potřebuje odsouhlasit zdroj hodnocení.

---

## 3. Dělá Milan

- **Nahrát v13.29 a v13.30.** Nejdřív worker (stačí z v13.30), potom web. Pravidla Firebase se od v13.28 nemění.
- Smazat `lepsi-uver.html` (stránka je zrušená, čeká na to jeden test).
- **TODO-413 Google Play:** 12 testerů na 14 dní, screenshoty, nový balík.
- **TODO-402:** screenshoty z mobilu pro úvodní stránku.
- **TODO-405:** e-mail pro obnovu hesla z vlastní domény, ať nepadá do spamu (nastavení DNS ve Firebase).
- ⚠️ **Anonymní přihlášení ve Firebase NEVYPÍNAT** – přihlašuje se jím FinanceFlow Inbox.

---

## 4. Nápady bez termínu

### Deník
- **395** Zbytek 3. části (mise, razítka i sbírka hotové ve v13.30): Poznámky jako dvě stránky s lístečky, dvoustrana na počítači, z nalepené účtenky otevřít účtenku, karty ve stylu Noční papír.
- **391** Společná stránka Deníku s partnerem, kam píšete oba.

### Účtenky a výrobky
- **340** Hromadně doplnit výrobce, původ a obal u starých karet výrobků (dnes až při dalším skenu).
- **341** Úplnost karty: „vyplněno 9 ze 14“ místo štítků „bez živin“.
- **360** Kratší karta pro výrobky bez kódu (vážené zboží). Dnes má řádky, které se nikdy nevyplní.
- **369** U účtenky z restaurace AI občas zařadí jídlo jako potravinu z obchodu. Opravit už při skenu.
- **388** Editor účtenky: ⭐ téma pro celou účtenku najednou, název „Druh“ všude stejně, modré štítky i v exportu.
- **399** Přiřadit konkrétnímu výrobku vlastní potravinu z NutriDatabáze.
- **401** Souhrn složení a éček za celý nákup ve Výživě (po TODO-400).

### Nákupy a ceny
- **348** Hlídání slev z letáků. Potřebuje souhlas Kupi.cz.
- **393** Můj košík podle obchodů: kolik by stál tvůj obvyklý nákup jinde.
- **394** Dobrá cena u regálu: naskenuješ kód a hned vidíš, jestli je to dobrá cena.
- **397** Statistika položek: klepnutím na řádek uvidíš jednotlivé nákupy.

### Práce a výplaty
- **346** Porovnat pásku s Pracovním kalendářem („v kalendáři 3 noční, zaplacené 2“).
- **347** Po příchodu skutečné pásky zpřesnit odhad příští výplaty.
- **349** Volné otázky na výplaty přes AI (dnes hotové bubliny).
- **392** V Reportu ukázat útraty i v hodinách práce.

### Peněženky a platby
- **367** Splátka z importu z banky se sama přiřadí k půjčce.
- **382** Doplnit pravidelné platby za minulé měsíce, když jsi šablonu založil pozdě.
- **387** Peněženka se zůstatkem „ke dni“: upozornit, že starší platby už se neodečtou.
- **407** Obnova ze zálohy: vybrat jen jednu účtenku, ne všechno.
- **416** Kalkulačka Nečekaný výdaj vezme limit a lhůtu ze skutečné kreditky.
- **427** Graf příjmů a výdajů pod sebou na jedné ose dní.

### Aplikace jako celek
- **342** Chytřejší překreslování: při změně dat nezmizí rozepsané políčko.
- **351** Vyskakovací okna nahradit panely přímo v kartě, s pamětí rozepsaného textu.
- **381** Jednorázové uvítací okno nebo oznámení všem.
- **389** Tracker × finance: k „pivu“ nebo „holiči“ připojit útratu a zapisovat z obou stran.
- **398** Výška grafů na počítači.
- **362** Inbox: načíst doručené platby samo při otevření, vydat na Google Play.

---

## 5. Odloženo a rozhodnuto

- **410 Kuličky „Jak moc to potřebuju?“** – návrh se líbí, zatím nedělat.
- **Repo zůstává veřejné** (28. 12.).
- **370 Komunitní kódy:** počítadlo potvrzení +1, +2 je hotové (v13.25). Další druh téže zkratky se ostatním nabídne od 2 lidí, jediný známý kód už od jednoho – tak to Milan chtěl.
- **371 Obecné potraviny bez kódu:** živiny se doplňují z NutriDatabáze (od v12.47). Hotovo.
- **376 Datum v transakci × účtence:** hotovo už od v12.34 – ✎ u platby z účtenky otevře rovnou účtenku, takže se datum nemá kde rozejít.
- **Nedělat:** A8 časová pásma · A12 angličtina (zatím) · A18 přístupnost · focení OBALU na kartě výrobku (skryté za `EAN_FOTO_KARTA`; focení tabulky živin je od v13.31 zpět, `EAN_FOTO_ZIVINY`) · původní cena z cenovky.

## 6. Údržba

- **424 App Check:** Inbox jde do databáze bez App Check, vynucení by ho odstřihlo. Nejdřív vyřešit Inbox.
- **383** Export CSV: části rozdělené účtenky nemají peněženku. **373** Obchody: rok podle vybraného měsíce.
- **366** Úklid komunitního katalogu (staré neviditelné záznamy).
- **379** Smazat starou kopii pravidel `.github/workflows/database.rules.json` a rozhodnout o `ai_memory/`.
- Mrtvý kód: asi 45 funkcí bez volání, část může volat administrace.
- Složky AI nástrojů v repu (`.agents`, `.claude`, `skills`…) může Milan smazat, na web nejdou.

## Před každým vydáním

- `python3 tools/beh_soucty.py` – projde celou aplikaci i grafy; přesun, rozdělená účtenka ani vyrovnání nesmí změnit žádné číslo.
- `bash tools/spust_testy.sh` (obsahuje i `smoke_soucty_pravidlo.js` – hlídač nových součtů v kódu).
- Číslo verze vždy jen o jednu výš, než kterou Milan naposledy dostal.
