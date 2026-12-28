# Otevřené úkoly FinanceFlow

> **Jediný aktuální přehled.** Stav k 2026-12-28 (Session 31, v13.28). Technické podrobnosti hledej v `todo.md` podle čísla.
> Co tu není, je hotové, zrušené nebo nahrazené. Staré sekce `todo.md` (před Session 30) jsou archiv.
> Při dokončení úkolu odstavec smazat a v `todo.md` označit ✅.

U každého úkolu: **jak je to dnes → co by se změnilo**, případně co je k tomu potřeba.

---

## 1. Na řadě (schváleno Milanem)

**Slovo „appka“ → „aplikace“** (v13.29)
Na viditelných místech je „appka“ v různých pádech 149×, v 33 souborech. Nahradí se správným tvarem („v appce“ → „v aplikaci“). Samostatná verze, protože se mění hodně souborů, ale jen slova.

**Deník – razítka za mise** (TODO-395)
Milan 28. 12.: odměna za splněnou misi = razítko. Návrhy razítek vybírá na plátně, potom se staví. Zbytek 3. části Deníku je v bodě 4.

**Widget nákupního seznamu**
Hotový v kódu (Inbox 0.2.0, web v13.24). Zbývá vyzkoušet na skutečném telefonu, jestli odškrtnutí na ploše dorazí do aplikace.

**Kalkulačky – historické srovnání**
Kolik byla průměrná mzda, důchod a ceny základních věcí dřív a dnes (např. dědův důchod kolem roku 1991). Data z ČSÚ a MPSV.

**TODO-429 · Cena talíře na osobu a den**
Dnes karta ukazuje jídlo za celou domácnost a měsíc. Nově i přepočet: kolik Kč, kcal a bílkovin vychází na jednoho člověka a den.

---

## 2. Čeká na tvoje rozhodnutí

**TODO-375 · Vybledlá účtenka (zkratky)**
- *Jak je to dnes:* položka z účtenky má zkratku přesně tak, jak je vytištěná („JOG.BOROVK.150G“). Podle ní aplikace pozná stejný výrobek příště a dosadí název, kód i kategorii.
- *Problém:* z vybledlé nebo zmačkané účtenky přečte AI zkratku špatně („JOG.BOR0VK.15OG“). Pro aplikaci je to nový, neznámý výrobek: založí se druhá zkratka, historie cen se rozdělí a název musíš vyplnit znovu.
- *Co by se změnilo:* ① u neznámé zkratky, která se skoro shoduje s nějakou známou, se objeví „Není to JOG.BOROVK.150G?“ a jedním klepnutím ji spojíš. ② Zkratku půjde ručně opravit. ③ Aplikace si opravu zapamatuje a příště ji udělá sama.
- *Otázka:* stačí nabídka na klepnutí (moje doporučení), nebo ať se skoro shodné zkratky spojují samy? Samo je pohodlnější, ale u podobných příchutí hrozí záměna.

**TODO-376 · Změna v transakci se nevrátí do účtenky**
- *Jak je to dnes:* účtenka a její transakce patří k sobě. Změníš-li datum na účtence, změní se i transakce. Opačně ne: opravíš datum v Transakcích a účtenka zůstane se starým datem. Nákup je pak v Transakcích v jiném dni než v Analýze účtenek, a na přelomu měsíce i v jiném měsíci.
- *Co by se změnilo:* oprava data v transakci opraví i účtenku. (Obě poloviny převodu a části rozdělené platby už se propisují.)
- *Otázka:* rovnou přepsat (moje doporučení), nebo se pokaždé zeptat „Změnit i na účtence?“

**Body za doporučení**
Tabulka v aplikaci slibuje 100 bodů za měsíc používání a 300 bodů, když pozvaný koupí Premium. Připisuje se ale jen 50 za registraci (a nově 50 za partnera). Buď ty dva řádky doprogramovat ve workeru, nebo smazat.

**Legal – 14 dní na odstoupení**
Věta o nevracení peněz platí (Milan 28. 12.). U prvního nákupu má ale spotřebitel ze zákona 14 dní na odstoupení. Chybí poučení při nákupu a souhlas se zahájením hned. Znění má potvrdit právník.

**Cizí peníze („Platím za někoho“)**
Platba za ženu nebo kolegu, kterou ti vrátí. Milan: „ještě probereme“. Nestavět, dokud neřekne.

**Objednávky z e-shopů**
Fakturu v PDF (Alza…) nasdílíš z e-mailu do FinanceFlow a ta z ní udělá účtenku s položkami. Dnes výběr souboru PDF nabízí, ale nezpracuje ho.

**TODO-378 · Míra spoření**
Čtyři místa v aplikaci počítají „míru spoření“ čtyřmi způsoby, takže čísla nesedí. Návrh: všude jen dvě jasně pojmenovaná čísla – „Zbylo z příjmu“ (příjmy − výdaje) a „Aktivně odloženo“ (co jsi opravdu poslal na spoření). Milan promýšlí.

**TODO-430 · Vývoj ceny 1 000 kcal**
Graf po měsících, kolik tě stojí 1 000 kcal z nákupů – vlastní „inflace jídla“. Otázka: patří do Ceny talíře, nebo do Inflace?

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
V administraci potvrdit navržené páry potravin (paprika, chléb…) a ručně přiřadit granátové jablko.

**TODO-361 · Revize kategorií a ☕ Sledovaná témata**
Téma jde napříč kategoriemi: káva z obchodu, kavárny i benzínky v jednom součtu. Potřebuju tvůj `categories.json`.

**TODO-400 · Tabulka éček**
U výrobku vysvětlí přídatné látky z obalu a jejich závažnost. Potřebuje odsouhlasit zdroj hodnocení.

---

## 3. Dělá Milan

- **Nahrát v13.27 a potom v13.28.** U v13.28 pořadí: pravidla Firebase → worker → web.
- Smazat `lepsi-uver.html` (stránka je zrušená, čeká na to jeden test).
- **TODO-413 Google Play:** 12 testerů na 14 dní, screenshoty, nový balík.
- **TODO-402:** screenshoty z mobilu pro úvodní stránku.
- **TODO-405:** e-mail pro obnovu hesla z vlastní domény, ať nepadá do spamu (nastavení DNS ve Firebase).
- ⚠️ **Anonymní přihlášení ve Firebase NEVYPÍNAT** – přihlašuje se jím FinanceFlow Inbox.

---

## 4. Nápady bez termínu

### Deník
- **395** Zbytek 3. části: Poznámky jako dvě stránky s lístečky, Sbírka razítek, dvoustrana na počítači, z nalepené účtenky otevřít účtenku, karty ve stylu Noční papír.
- **391** Společná stránka Deníku s partnerem, kam píšete oba.

### Účtenky a výrobky
- **340** Hromadně doplnit výrobce, původ a obal u starých karet výrobků (dnes až při dalším skenu).
- **341** Úplnost karty: „vyplněno 9 ze 14“ místo štítků „bez živin“.
- **360** Kratší karta pro výrobky bez kódu (vážené zboží). Dnes má řádky, které se nikdy nevyplní.
- **369** U účtenky z restaurace AI občas zařadí jídlo jako potravinu z obchodu. Opravit už při skenu.
- **370** Kód výrobku od komunity přiřadit sám až od 2 lidí, dnes stačí jeden.
- **371** Obecné potraviny bez kódu (rajče, rohlík) s vlastními živinami.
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
- **Nedělat:** A8 časová pásma · A12 angličtina (zatím) · A18 přístupnost · focení na kartě výrobku (skryté za `EAN_FOTO_KARTA`) · původní cena z cenovky.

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
