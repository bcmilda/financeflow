# Plán · Session 31 (web FinanceFlow)

> Připraveno na konci Session 30 (2026-12-05). Výchozí stav: **v12.95** (Milan nahrává sám; ověřit, že GitHub `dev` = v12.95). Worker **v12.86** a pravidla DB **v12.92** – ověřit, jestli jsou nasazené. Testy: 270 sad `bash tools/spust_testy.sh` + `node tools/check_tdz.js` + pravidla (`tools/test_pravidla_firebase.js`).
> Pracovní jazyk čeština, odpovědi krátce (Milan čte na telefonu), výsledek první, u každé změny cesta v appce. Číslo další verze: **v12.96**.

## 0 · Na začátku
1. Přečíst `doc/CLAUDE.md` (sekce Session 30), `doc/Summary_s30.md` (i Dodatek v12.89 → v12.95), tento plán, `doc/todo.md` od „Session 30 · dokončení“.
2. Ověřit GitHub `dev` (`git fetch`, `git diff`) – hlavně, že je smazaná `lepsi-uver.html`. **Nepushovat.**
3. Paměť projektu: `areas/financeflow-backlog.md`, `areas/google-play-release.md`.

## 1 · Kontrola na skutečných datech (Milan)
- **Finanční radar → 💸 Do výplaty:** rozpis 🧮 (odloženo, schodek), stav, upozornění 💳 – sedí na skutečný účet?
- **Peněženky a karty:** nastavit kreditku (limit 20 000, poplatek 1 %, splatnost 45 dní, zůstatek záporně) a Edenred (🎁 benefitní karta); zapsat jeden nákup „Zaplaceno více způsoby“.
- **Zůstatek běžného účtu proti bance:** Transakce → Filtr → peněženka, první den, kdy se čísla rozejdou (výběry z bankomatu jako výdaj, duplicity, chybějící přesun z kreditky). Pak případně TODO-411.
- **⚠️ Podezřelé:** semafor a podkategorie na skutečných párech.
- Z plánu S30 dál nekontrolováno: v12.67–v12.69 (filtr „❔ ?“, Výplatnice, Deník na PC, Statistika položek, Kalkulačky).

## 2 · v12.96 – sleva na celý nákup (TODO-409, schváleno)
- 🎟️ řádek „Sleva na nákup“ v editoru účtenky; AI analyzér vrací slevu dokladu zvlášť (worker).
- Mimo sledování cen, Inflaci, rozpětí a Výživu; ve Slevách „Kupóny a slevy na nákup“; do kategorií poměrem.
- 1+1 na dvou řádcích → 50 % na oba kusy; přiřazení k položce jen u silného kandidáta.
- Poznámka ve Statistice položek „ceny z účtenky, bez slev na celý nákup“.

## 3 · Google Play (TODO-413)
- 12+ testerů na 14 dní, screenshoty z telefonu (nabídka: zarámovat 1080×1920 s popisky), potvrdit odstavec Premium v `legal.html`, nový balík (minSdk 24, versionCode 2), pak žádost o produkci.

## 4 · Otázky na Milana (nezodpovězené)
**Ze Session 30:**
1. **🔍 Sesouhlasit s bankou** (TODO-411) – udělat?
2. **Plánovaný výdaj** (TODO-412) – jak ho chceš zadávat (Přání a cíle s odhadem, nebo nová položka v Budoucích platbách bez data)?
3. **Musím / Potřebuji / Chci** (TODO-410) – pustit se do toho? A má platit výchozí podle kategorie s výjimkou u podkategorie?
4. **Výchozí charakter výdaje** (TODO-414) – předvyplnit u kategorií, ať Radar neukazuje skoro vše „Neurčeno“?
5. **Odstavec Premium v `legal.html`** (vrácení peněz) – potvrdit, nebo upravit.
6. **Ořechy obecně:** přidat do seznamu druhů „směs ořechů“ (pro studentské směsi), nebo stačí konkrétní druhy?

**Z plánu Session 29 (otázky 3–6), dál otevřené:**
7. **Mise v Deníku:** jaká odměna za vlastní misi – razítko, body za doporučení, nebo jen záznam?
8. **Bonus za partnera** (`PARTNER_BONUS_PTS`, nikdy nefungoval): zrušit, nebo udělat přes worker?
9. **Stripe × body za doporučení** (`premiumUntil` může přepsat Stripe): řešit hned, nebo až se to stane?
10. **TODO-390 Vozidla – Čistý náklad Kč/km:** jen tankování od prvního zápisu tachometru?
11. **TODO-378 čtyři „míry spoření“** – Milan je chtěl nejdřív vysvětlit na příkladu.
12. **Firebase konzole:** je vypnuté anonymní přihlášení a zapnutý App Check?

## 5 · Backlog (Milan rozhodne pořadí)
- TODO-395 Deník 3. část (Poznámky, mise a razítka, sbírka razítek) · TODO-400 éčka (čeká na tabulku) · TODO-401 Výživa fáze 6 · TODO-402 landing (screenshoty) · TODO-404 Inbox Revolut · TODO-405 reset hesla z domény · TODO-407 obnova jen části zálohy.
- TODO-391 sdílená stránka s partnerem · TODO-392 cena v hodinách práce v Reportu · TODO-393 Můj košík podle obchodů · TODO-394 Dobrá cena u regálu · TODO-397–399 návrhy z S29.
- Starší: TODO-361 revize kategorií, TODO-375, 376, 382, 388, 389, 379.

## 6 · Moje návrhy
- **TODO-416:** kreditka v Nečekaném výdaji (skutečný limit, poplatek a lhůta) a vyčerpaná částka jako krátkodobý dluh v Čistém majetku.
- **Benefitní karta:** dobití bodů od zaměstnavatele jako opakovaná šablona příjmu (měsíčně) – jen nápověda v okně peněženky.
- **Zaplaceno více způsoby u importu z banky:** když notifikace platby kartou sedí na účtenku s Edenredem, nabídnout doplnění druhé platby.
- **Do výplaty:** u schodku ukázat, ze kterých cyklů je (klik na řádek rozpisu).

---

# Aktualizace 2026-12-09 (po „Session 30 · pokračování“) – PLATÍ TENTO PLÁN

> Výchozí stav: **v13.06** (lokálně commit c26361d + dokumentace). Milan nahrává sám – na začátku ověřit, že GitHub `dev` a web mají v13.06 (v12.96–v13.06 vznikly 2026-12-05 až 12-09). Worker **v13.02** nasazen 2026-12-09. Pravidla DB v12.92 – ověřit nasazení. Další verze: **v13.07**. Testy: 282 sad (`bash tools/spust_testy.sh`) + pravidla 154/154.
> Shrnutí: `doc/Summary_s30.md` → „Session 30 · pokračování“ + Dodatky v13.05 a v13.06. Úkoly: `doc/todo.md` → TODO-417–428. Rozhodnutí ADR-313–318. Opravy FIX-561–578. Pravidlo **SKILL 143** (placené API).

## A · Na začátku
1. Přečíst `doc/CLAUDE.md` (sekce „Session 30 · pokračování“), konec `doc/Summary_s30.md`, tuto sekci, `doc/todo.md` (TODO-417–428), SKILL 143 v `doc/CLAUDE_SKILLS.md`.
2. **API kredit:** Console hlásila „credit balance is too low“ – ověřit, že Milan dokoupil (limit 50 $ není kredit). Pak 🛡️ Admin → 🌍 Komunitní aktivita & spotřeba AI: měří se všechny typy volání?
3. Hook: Bash na `js/admin.js`, `doc/CLAUDE.md`, `doc/todo.md`, `cloudflare-worker/worker.js` neprojde – Read/Edit + samostatný `cp`. Neobcházet.
4. Sekce 1, 2 a otázka 10 výše jsou hotové nebo nahrazené (sleva na nákup v12.98, Google Play grafika a snímky nahrány, TODO-390 → TODO-417).

## B · Pořadí práce (Milan)
1. **⛽ Tankování** (TODO-417) – počátek vozidla (datum koupě + tachometr), první tankování = počátek, Čistý náklad Kč/km na stejném základu jako Cena za km. Nejdřív odpověď: počáteční tankování do Ceny za km, nebo jen do Zaplaceno celkem?
2. **A5** ošetření textu (TODO-418) + běhový test s vloženým HTML; potom A23 (SRI).
3. **🏷️ Pojmenování čísel účtů** (TODO-419).
4. **A4** index transakcí (TODO-420).
5. **A9 + cesta nováčka** (TODO-421) – nejdřív návrh obrazovky Milanovi.
6. **A13** rozdělit administrační modul (TODO-422).
7. **A15, A21, A22** (TODO-423).
8. **App Check** (TODO-424).
9. **💡 Rychlá kontrola zdarma** (TODO-425).
10. Fronta: karta „Kolik jsem ušetřil“ (TODO-426), graf příjmy × výdaje (TODO-427, odloženo), kreditka podle výpisu (TODO-428, až pošle fotku).

## C · Úkoly pro Milana
- Nahrát v12.99–v13.06 (pokud ještě ne) a dokoupit API kredit.
- Firebase: anonymní přihlášení může vypnout (appka ho nepoužívá).
- Google Play: 12 testerů na 14 dní uzavřeného testování, pak žádost o produkci.
- Poslat fotku výpisu kreditky (TODO-428).

## D · Otázky (sekce 4 výše) stále otevřené
Body 1–9 a 11 beze změny. Bod 10 → TODO-417, bod 12 → TODO-424.

## E · Nedělat (Milan)
A8 časová pásma, A12 angličtina (zatím), A18 přístupnost, zařazení výrobku podle kategorie Open Food Facts, levnější model pro chat (zůstává Sonnet).
