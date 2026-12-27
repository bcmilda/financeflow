# Otevřené úkoly FinanceFlow

> **Jediný aktuální přehled.** Stav k 2026-12-28 (Session 31, v13.25). Podrobnosti hledej v `todo.md` podle čísla.
> Co tu není, je hotové, zrušené nebo nahrazené. Staré sekce `todo.md` (před Session 30) jsou archiv.
> Při dokončení úkolu řádek smazat a v `todo.md` označit ✅.

## Na řadě (schváleno Milanem)
| Úkol | Co | Poznámka |
|---|---|---|
| Widget | Ověřit na skutečném telefonu (Inbox 0.2.0, web v13.24, pravidla v13.24) | Kód je typově zkontrolovaný proti Androidu 14 a logika otestovaná, na telefonu ještě neběžel. Obnova po ~30 min, ⟳ nebo otevření Inboxu; okamžitá by chtěla FCM |
| TODO-421 | 🌱 Sbírám data + cesta nováčka (audit A9) | náhled na plátně schválen |
| Kalkulačky | Historické srovnání mezd, důchodů a cen (děda: důchod kolem 1991) | data dohledat z ČSÚ / MPSV |
| TODO-429 | 🍽️ Cena talíře na osobu a den | |

## Čeká na Milana (rozhodnutí)
| Úkol | Otázka |
|---|---|
| Cizí peníze | Přepínač „🤝 Platím za někoho“ – Milan 27. 12.: „ještě probereme“. Nestavět, dokud neřekne |
| Objednávky z e-shopů | PDF faktura + Sdílet do FinanceFlow (navrženo 23. 12.). Výběr souboru u účtenek PDF nabízí, ale nezpracuje ho |
| TODO-378 | Názvy měr spoření: „Zbylo z příjmu“ × „Aktivně odloženo“ |
| TODO-430 | Vývoj ceny 1 000 kcal: do Ceny talíře, nebo do Inflace? |
| TODO-428 | Fotka výpisu kreditky |
| TODO-404 | Upozornění „z telefonu X dní nic nepřišlo“ |
| TODO-415 | NutriDatabáze – potvrdit návrhy |
| TODO-411, 412, 426 | Sesouhlasit s bankou · Plánovaný výdaj · Kolik jsem ušetřil |

## Dělá Milan
- Nahrát na GitHub `dev` v13.23, v13.24 a v13.25 (na GitHubu `dev` je k 27. 12. v13.22), pravidla `database.rules.json` v13.24 a worker v13.25. Inbox 0.2.0 je nahraný a sestavený a smazat `lepsi-uver.html`.
- TODO-413 Google Play: uzavřený test a produkce. TODO-402 screenshoty pro landing. TODO-405 reset hesla z vlastní domény.
- ⚠️ **Anonymní přihlášení ve Firebase NEVYPÍNAT** – přihlašuje se jím FinanceFlow Inbox.

## Před každým vydáním
- `python3 tools/beh_soucty.py` – projde celou appku i grafy; přesun, rozdělená účtenka ani vyrovnání nesmí změnit žádné číslo.
- `bash tools/spust_testy.sh` (obsahuje i `smoke_soucty_pravidlo.js` – hlídač nových součtů v kódu).
- Číslo verze vždy jen o jednu výš, než kterou Milan naposledy dostal.

## Údržba
- TODO-424 App Check: pozor, Inbox jde do databáze přes REST bez App Check → **vynucení pro Realtime Database by ho odstřihlo**. Nejdřív vyřešit Inbox.
- TODO-368 stará rezerva v `obrazDopadStylu` × `_s3Rezerva`. TODO-383 export CSV rozdělené účtenky bez peněženky. TODO-373 Obchody: rok podle vybraného měsíce.
- Mrtvý kód: zbývá asi 45 funkcí bez volání – buď je používá test, nebo je může volat administrace (nejde ověřit z příkazové řádky).
- Složky AI nástrojů v repu (`.agents`, `.claude`, `skills` … 32× totéž) – na web už nejdou, z repa je může Milan smazat.

## Odloženo (návrh schválen, zatím nestavět)
- TODO-410 Kuličky 1–5 „Jak moc to potřebuju?“ – Milan 23. 12.: „návrh se mi líbí, zatím nedělej“. Náhled na plátně.

## Nápady bez termínu
TODO-340, 341, 342, 346–349, 351, 360, 366, 367, 369–371, 379, 381, 382, 387–389, 391–395, 397–401, 407, 414, 416, 427.

## Nedělat (rozhodl Milan)
A8 časová pásma · A12 angličtina (zatím) · A18 přístupnost · focení na kartě výrobku (skryté za `EAN_FOTO_KARTA`) · původní cena z cenovky.
