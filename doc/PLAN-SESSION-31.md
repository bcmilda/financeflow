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
