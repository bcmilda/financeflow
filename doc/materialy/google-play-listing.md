# FinanceFlow – Google Play balík (store listing)

> Aktualizováno 2026-12-01 (Session 30, v12.92), úplný popis verze 2 dne 2026-12-06. Texty česky (primární trh CZ).

---

## 1. Název aplikace (max 30 znaků)

```
FinanceFlow: Rozpočet & výdaje
```
*(30 znaků)*

## 2. Krátký popis (max 80 znaků)

```
Sleduj výdaje, plánuj rozpočet a měj přehled o financích. Účtenky čte AI.
```
*(73 znaků)*

## 3. Plný popis (max 4000 znaků)

- **Verze 2 (2026-12-06):** `outputs/play/popis-google-play-v2.txt`, **3 860 znaků** (spočítáno skriptem; UTF-16 3 880). Nový úvod (propojení příjmů, výpisů a účtenek), blok „PROČ PRÁVĚ FINANCEFLOW“ (5 výhod), 3 mezititulky: Základ · Chytrá analýza · Navíc pro domácnost. Všech 17 sekcí zachováno. Doplněná slova: správa peněz, finanční přehled, sledování výdajů, plánování rozpočtu, rodinný / domácí rozpočet, sledování cen, finanční rezerva. Podle připomínek ChatGPT (Gemini počítal znaky špatně – 2 600 místo 3 419).
- **Verze 1 (2026-12-01):** `popis-google-play.txt`, 3 419 znaků.
- Zásady: žádná zmínka o nákupu Premium mimo Google Play, žádné „nejlepší“, žádný otisk prstu (appka má jen PIN), poslední věta „FinanceFlow neposkytuje finanční poradenství ani úvěry“. Milan ponechal „anonymně s ostatními uživateli“ a „připomeneme ti blížící se splátku“ (upozornění ověří později).

## 4. ASO klíčová slova

Hlavní: **rozpočet, výdaje, finance, peníze, úspory, účtenky**
Vedlejší: osobní finance, sledování výdajů, domácí rozpočet, půjčky, splátky, spoření, skener účtenek, bankovní výpis, inflace, kalkulačky

## 5. Nastavení obchodu

- **Kategorie:** Finance
- **Štítky:** Osobní finance, Kalkulačky, Skenování čárových kódů, Nakupování, Poznámkový blok
- **Kontakt:** info@financeflow.cz · web https://financeflow.cz · telefon prázdný
- **Externí marketing:** zapnutý
- **Cílové publikum:** 18+

## 6. Deklarace „Obsah aplikace“ (hotové 2026-12-01)

- **Zásady ochrany soukromí:** https://financeflow.cz/legal.html#privacy (provozovatel Milan Migdal, IČO 29719313, Lučina 97, 739 39 Lučina)
- **Přihlašovací údaje:** review účet `bc.milda+review@gmail.com`, Premium zapnuté, ukázková data z `tools/demo_data.js` (Nastavení → Automatické zálohy → 📂 Obnovit ze souboru), jazyk English
- **Zabezpečení údajů:** nic se nesdílí; shromažďováno – Jméno, E-mail, ID uživatelů, Historie nákupů, Jiné finanční údaje (povinné); Fotky, Soubory a dokumenty, Jiné zprávy v aplikaci, Interakce s aplikací, Jiný obsah generovaný uživateli, ID zařízení, Přibližná poloha (volitelné); Protokoly selhání, Diagnostika (povinné). Smazání účtu: https://financeflow.cz/smazani-uctu.html · smazání dat: …#smazani-dat
- **Finanční funkce:** „Jiné“ – osobní evidence financí, žádné finanční služby (stránka lepsi-uver.html s formulářem zrušena ve v12.92)
- **Inzertní ID:** Ne

## 7. Grafika

| Asset | Rozměr | Stav |
|---|---|---|
| Ikona | 512 × 512, plný čtverec bez průhlednosti (zaoblení dělá Google) | ✅ `ikona-512.png` (tools/play_grafika.py) |
| Hlavní grafika | 1024 × 500, bez průhlednosti | ✅ `hlavni-grafika-1024x500.png` |
| Snímky telefonu | 2–8, poměr 9:16 (1080 × 1920), pro propagaci 4+ | ⏳ Milan nafotí z review účtu, Claude orámuje na 1080×1920 s titulkem |
| Tablet, rozkládací, počítač, XR, video | volitelné | přeskočeno |

Doporučené snímky: Dashboard · Analýza účtenek · Finanční radar · Měsíční report · Půjčky · Kalkulačky.

## 8. Zbývá

- [ ] Nahrát na web legal.html (adresa), smazani-uctu.html, v12.91–v12.92, smazat lepsi-uver.html, nasadit Firebase rules
- [ ] Snímky obrazovky
- [ ] Build AAB (TWA) a vydání ke kontrole
- [ ] Vložit úplný popis verze 2 do Play Console

---

*Google Play balík · FinanceFlow · aktualizace 2026-12-06*
