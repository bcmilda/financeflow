# doc/design – návrhy vzhledu (S30, v12.73)

Sem patří **vizuální návrhy**: plátna z Claude Designu, náhledy obrazovek, mockupy.
Claude si tuhle složku čte na začátku session, takže nic nemusíš přikládat zvlášť.

## Jak ukládat

- Jedna podsložka na téma: `doc/design/<tema>/`, například `doc/design/denik/`.
- Soubory pojmenuj tak, aby bylo poznat co a kdy: `koncept-kniha-S29.html`, `vyber-skinu-S30.png`.
- K tématu stačí krátký `README.md`: co návrh ukazuje, co je **rozhodnuté**, co je **hotové v appce** a co ještě ne.
- Plátna z Claude Designu exportuj jako HTML nebo PNG, případně jen vlož odkaz do tabulky níž.
  Claude umí plátna otevřít přímo podle názvu nebo odkazu.

## Pozor

- **Repo je veřejné.** Do návrhů nepatří skutečná data, jako částky z tvých účtů, jména nebo screenshoty s reálnými transakcemi.
  Před uložením je rozmaž nebo použij testovací data.
- Složka `doc/` se **nenasazuje na web**: `firebase.json` → `hosting.ignore` obsahuje `doc/**` (od v12.73).
- Do `doc/` Claude jen dopisuje, nic nepřepisuje ani nemaže (pravidla v `doc/CLAUDE.md`).

## Plátna a dokumenty v Claude (artefakty)

| Téma | Název | Druh | Odkaz |
|---|---|---|---|
| Deník | Deník jako kniha – návrh | plátno (Design) | https://claude.ai/artifact/9oNV9YbwkkiuN8i2Cuoz9g |
| Deník | Deník – koncept přepracované knihy (artboardy 8–14) | plátno (Design) | https://claude.ai/artifact/6HbQXqfNKxqrnyPRBCq17x |
| Finanční deník (nová appka) | Finanční deník – plán nové aplikace | dokument (Docs) | https://claude.ai/artifact/FE4WPy5BLQjjKK7sAHm9kQ |
| Finanční deník (nová appka) | Finanční deník | webová stránka | https://claude.ai/artifact/McYDZgNJsJG15qSpYid9WZ |

Odkazy jsou soukromé, otevřeš je jen ty a Claude ve tvém účtu.
Návrhy pro **samostatný Finanční deník** patří do jeho repa `bcmilda/financni-denik`, ne sem.
