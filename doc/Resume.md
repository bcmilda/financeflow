# Resume - FinanceFlow Session 13

> **Doplnění Session 25** (2026-10-09): na konci souboru nová sekce „Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61“ včetně dodatku v11.28–v11.30. Přehled v `doc/Summary_s25.md`.
> **Doplnění Session 29** (2026-11-23): na konci souboru nová sekce „Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69“. Přehled v `doc/Summary_s29.md`, plán `doc/PLAN-SESSION-30.md`.
> **Doplnění Session 30 (průběžně)** (2026-11-28): na konci souboru sekce „Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav)“. Přehled v `doc/Summary_s30.md`.

Verze: v8.10 -> v8.24 (15 verzi)
Datum: 18.-20. 6. 2026
Jazyk: cestina . Stack: Vanilla JS, Firebase, Cloudflare Workers, Claude API

---

## Hlavni milniky session

1. KRITICKY fix uniku dat mezi uzivateli - reset stavu + odpojeni listeneru pri odhlaseni, cisty novy uzivatel, 100% mazani dat
2. Velky refaktor cilu - reverz penez mazanim transakce, menovy prepocet, slouceny modal Prani/Cil
3. Kategorie virtualnich presunu v realnych datech - zadne vymyslene ID, hledani podle jmena
4. API tracking - tokeny + naklady v Kc per user/typ + komunitni agregace v admin panelu
5. Worker model fix (claude-sonnet-4-6) - zprovozneni vsech AI funkci
6. Bezove tema, skore aktivity, sloupce tabulky, slouceny komunitni bar
7. Export CSV, vyhledavani napric mesici, mesicni checklist, stranka napovedy
8. COICOP vyjasneni - coicopOverrides vs shared, oznaceni sdilenych podkategorii
9. Verzovaci hlavicky souboru - okamzita identifikace aktualnosti

## Deploy stav
- Hosting: firebase deploy --only hosting
- Worker: Cloudflare Dashboard (model fix + token tracking nasazeno)
- Pravidla: database_rules.json (welcomeMessage + aiUsage)
- POZOR: overit secrets FIREBASE_SERVICE_ACCOUNT + FIREBASE_DB_URL v Cloudflare (rate limiting + token tracking)

## Otevrene body
- TODO-137 Cookie/consent UI (GDPR)
- TODO-138 Hlidac souctu limitu kategorii
- TODO-139 Doporucene limity v checklistu
- TODO-140 Checklist pokyn nastav limit
- TODO-141 Kategorie typu presun pro sporeni/investice
- TODO-142 Plna telemetrie aktivity
- TODO-075 AI Rate Limiting aktivace (pending secrets)

---

ID rozsah Session 13: FIX-147-159, TODO-137-142, ADR-065-072

---

# Resume – FinanceFlow Session 22

Verze: v10.59 → v10.82 (24 verzí)
Datum: 12.–16. 9. 2026
Jazyk: čeština · Stack: Vanilla JS, Firebase, Cloudflare Workers, Claude API

## Hlavní výstupy
- **Finanční skóre v2** – váhy místo bodovacích tabulek, práh pokrytí,
  rezerva proti výdajům
- **Finanční obraz v1** – čtyři složky, škála 0–200, teploměrová stupnice
- **Deníkové poznámky k výdajům** – nový modul `poznamky.js`
- **Simulátory vah** v admin panelu pro skóre i Obraz
- **Inflace z ČSÚ** přes Cloudflare Worker (sada CEN0101E)
- **Nahlášení špatně přečtené účtenky** i s fotkou, po výslovném souhlasu

## Opravy
20 oprav (FIX-327 až FIX-346). Nejzávažnější: řetězec vad u účtenek
(prompt neznal Kauflandovu slevu a zároveň nutil analyzér čísla srovnat),
dělení účtenky na sedm transakcí od v6.88, a Service Worker uvízlý na v10.66.

## Dva systematické audity
Synchronizační schéma (37 polí, 41 modulů) a řetězec účtenka → transakce →
statistiky. Výstupem `tools/smoke_schema.js` – audit, který se opakuje sám.

## Nová poučení
SKILL 45–49: navrhovat podle chování ne podle názvu · dotáhnout důsledky
změny · tiché selhání je horší než pád · testy jsou nástroj session ·
ukládat jen to, co se nedá dopočítat.

---

# Resume – FinanceFlow Session 25

Verze: v11.30 → v11.61 (31 verzí) + dodatek v11.28–v11.30
Datum: 5.–9. 10. 2026
Jazyk: čeština · Stack: Vanilla JS, Firebase RTDB, Cloudflare Workers + R2 + Browser Rendering, Claude API, Resend

## Hlavní výstupy
- **Stabilita dat** – audit přepisů, tří-cestné slučování po záznamech, ochrana rozpracované práce, offline bez ztrát
  (v11.52)
- **Produktový katalog** – gramáž, pobočka, sdílené ceny po krajích, číselník CZ-COICOP 2018 s 5. úrovní,
  📐 Statistika položek
- **Karta výrobku v2** – bloky, tři názvy (EAN / přední strana / CZ popisek), COICOP panel na řádku, ruční živiny
- **📦 Moje výrobky** – samostatná záložka, K vyřízení, zápis názvu neznámého kódu
- **Čekací okno** při analýze účtenky
- **Měsíční report** – e-mailem jako PDF a AI komentář z ověřených čísel
- **Google Play** – smazání účtu i z Firebase Auth, `smazani-uctu.html`, podklady v3

## Opravy
38 oprav (FIX-405 až FIX-442). Nejzávažnější:
- ozvěna vlastního uložení nahrazovala objekty (společná příčina ztracených fotek a EAN kódů)
- editor nové účtenky ztrácel úpravy
- data v letním čase o den dřív
- worker dával platícím limity Free

## Nová poučení
SKILL 71–80:
- hledat společnou příčinu
- negativní kontrola
- nezávislá revize
- stav v okně
- den nikdy přes UTC
- nepřebírat mezi různými poli
- kontrola v Chromiu
- TODO z dokumentace
- synchronní zámek
- testy se změnou UX

ID rozsah Session 25: FIX-405–442, TODO-323–332, ADR-183–202, SKILL 71–80

## Dodatek v11.58–v11.60 (2026-10-09 večer) **(Session 25)**

v11.58 vlastní SVG ikony (automaticky přes taxonomii) · v11.59 Měsíční report: neměřené skóre a zarovnání · v11.60 jednotná karta výrobku s osobní kartou pro položky bez kódu. Rozhodnutí: admin schvaluje jen nové karty a změny názvů (ADR-206). ID: FIX-443–446, ADR-203–206, TODO-333–335, SKILL 81–83.

## Dodatek v11.61 (2026-10-10) **(Session 25)**

- **v11.61:** Open Food Facts jen doplňuje (ADR-207), jedna karta všude s opravou každého políčka a štítkem zdroje (ADR-208). FIX-447 až 450, SKILL 84–85, TODO-336–341. **Celkový rozsah Session 25:** FIX-405–450, TODO-323–341, ADR-183–208, SKILL 71–85.

## Dodatek v11.62–v11.89 (2026-10-10 až 2026-10-18) **(Session 26)**

- **v11.62–v11.83:** výplatnice a kalendář (odhad výplaty, roční zúčtování), účtenky, Nutri-Score z OFF. **v11.84–v11.89:** Měřidla (VT/NT, karta s panely, plyn, voda, zálohy jako šablona), viditelné filtry Transakcí, megagraf jako samostatná stránka, tankování z účtenky, 📲 Notifikace z telefonu (pozastaveno, TODO-357). **Celkový rozsah Session 26:** FIX-451–483, ADR-209–231, SKILL 86–97, TODO-342–357. Plán další: `PLAN-SESSION-27.md`.

## Dodatek v11.90–v12.10 (2026-10-19 až 2026-10-24) **(Session 27)**

- **v11.90–v11.96:** 🧮 Kalkulačky s Monte Carlo, ruční účtenka, karta Mapy podle kódu, víc druhů u zkratky, 🔎 Zeptej se svých dat. **v11.97–v12.02:** Čistý majetek, rezerva a dluhy ke konci vybraného měsíce, 📜 Změny půjčky, splátky ze šablony. **v12.03–v12.10:** duplicity, Doručené v2, Stejné se stejným, 🏪 Trend obchodů, jednotky, oprava názvu v kartě, pasti v zařazení, katalog nákupního seznamu. FIX-484 až 492, ADR-235 až 247, SKILL 98–105, TODO-358–371. Přehled `Summary_s27.md`.

- **v12.11–v12.12:** Analýza účtenek od vybraného měsíce (ADR-248), 🔗 Spojit s… (ADR-249), report strana Obchody (ADR-250), převodník měn, druh a věk u narozenin (ADR-251), FIX-493. **Celkový rozsah Session 27:** v11.90 → v12.12 · FIX-484–493 · ADR-233–251 · SKILL 98–107 · TODO-358–373.

---

- **Session 29 · v12.43 → v12.69** (12.–23. 11.): Průvodce, NutriDatabáze, Tracker, audit S29 (inflace, AI, komunita), bezpečnost B1–B10, Deník jako kniha (desky, záložky, dvoustrana, 10 listů), chytré pohledy (Skutečné slevy, Co kdyby zdražilo, Cena talíře, Skutečná hodinová mzda), Finanční radar s jedním příjmem, skener s OCR číslic, sleva bez řádkové částky, duplikáty, kalkulačky jako dlaždice. **Celkový rozsah:** FIX-517–538 · ADR-276–294 · SKILL 121–129 · TODO-395–399. Přehled `doc/Summary_s29.md`.

---

# Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav) **(Session 30)**

S30 (zatím v12.70 → v12.87): editor účtenky a import z Excelu, přesnější predikce, sjednocení obchodů, nová 🥗 Výživa (fáze 1–4 + vejce, káva, čaj), opravy Měsíčního reportu, témata u rozdělených plateb, osiřelá aktiva, stránka drží místo při změně měsíce. Worker v12.86 čeká na nasazení.

- **Session 30 · v12.69 → v12.95** (24. 11.–4. 12.): editor účtenky a import z Excelu, predikce, sjednocení obchodů, 🥗 Výživa (fáze 1–4), Měsíční report, kalkulačky Nečekaný výdaj a Nižší sazba, akce z regálu a rozpětí cen, angličtina (`i18n.js`), Google Play (deklarace, `legal.html`, zrušení `lepsi-uver.html`), Podezřelé se semaforem, Do výplaty se schodkem a odloženými penězi, Peněženky a karty (benefitní karta, platba více způsoby, kreditka), spoření pro děti. **Celkový rozsah:** FIX-539–560 · ADR-295–312 · SKILL 130–142 · TODO-400–416. Přehled `doc/Summary_s30.md`, plán `doc/PLAN-SESSION-31.md`.
