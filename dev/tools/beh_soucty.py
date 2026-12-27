# FinanceFlow · v13.23 · beh_soucty.py · 2026-12-23
#  Test součtů v celé appce (Milan: „tyto chyby opravujeme často, ale pokaždé na jiném místě“).
#  Projde všechny stránky, jejich záložky i grafy čtyřikrát: základ a tři varianty, které mění jen ZÁPIS
#  (přesuny tam a zpět, rozdělená účtenka, vyrovnání). Každé číslo musí zůstat stejné. Výjimky jsou v POVOLENO.
#  Spustit před KAŽDÝM vydáním:  python3 tools/beh_soucty.py [složka appky]     (potřebuje Playwright + Chromium)
import sys, os, json, re, difflib, mimetypes
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ZDE = os.path.dirname(os.path.abspath(__file__))
KOREN = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(ZDE)
JS = open(os.path.join(ZDE, 'beh_soucty_stranka.js'), encoding='utf-8').read()
JS = JS[JS.index('async (varianta)'):].rstrip().rstrip(';')
DATA = open(os.path.join(ZDE, 'beh_soucty_data.json'), encoding='utf-8').read()
#  Stránky, kde se seznam transakcí měnit MÁ (nový řádek přesunu) – u nich se kontrolují jen částky v souhrnu.
POVOLENO = {
    'transakce': 'seznam transakcí ukazuje i přesuny',
    'ucet': 'počet záznamů v účtu',
}
#  Seznam Poslední transakce: rozdělená účtenka v něm musí být jednou, přesun a vyrovnání v něm být smí.
POVOLENO_VARIANTA = {('presuny', 'Poslední transakce'), ('vyrovnani', 'Poslední transakce')}
def beh(varianta):
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
        chyby = []; pg.on('pageerror', lambda e: chyby.append(str(e)[:160])); pg.on('dialog', lambda d: d.dismiss())
        def obsluz(route):
            u = urlparse(route.request.url)
            if u.hostname != 'ff.local': return route.abort()
            f = os.path.join(KOREN, u.path.lstrip('/') or 'app.html')
            if not os.path.isfile(f): return route.fulfill(status=404, body='')
            typ = 'application/javascript' if f.endswith('.js') else (mimetypes.guess_type(f)[0] or 'application/octet-stream')
            route.fulfill(status=200, body=open(f, 'rb').read(), headers={'Content-Type': typ})
        pg.route('**/*', obsluz)
        pg.goto('http://ff.local/app.html', wait_until='load', timeout=60000)
        pg.evaluate("d=>localStorage.setItem('ff_v43_local',d)", DATA)
        pg.reload(wait_until='load'); pg.wait_for_timeout(1200)
        pg.evaluate("()=>{try{signInLocal()}catch(e){}}"); pg.wait_for_timeout(1500)
        r = pg.evaluate('(' + JS + ')(' + json.dumps(varianta) + ')'); b.close()
    return r, chyby
def main():
    zaklad, ch = beh('zaklad'); znovu, _ = beh('zaklad')
    kolisa = {k for k in zaklad if zaklad[k] != znovu.get(k)}
    print(f'{len(zaklad)} pohledů, {sum(len(v) for v in zaklad.values())} řádků, {sum(x.startswith("GRAF") for v in zaklad.values() for x in v)} grafů · kolísá samo: {sorted(kolisa) or "nic"}')
    spatne = 0
    for v, nazev in [('rozdelena', 'rozdělená účtenka'), ('presuny', 'přesuny mezi peněženkami'), ('vyrovnani', 'vyrovnání')]:
        r, c = beh(v); nalez = 0
        for k in zaklad:
            if k in kolisa or k not in r or r[k] == zaklad[k] or k.split(' › ')[0] in POVOLENO or (v, k) in POVOLENO_VARIANTA: continue
            d = [x for x in difflib.unified_diff(zaklad[k], r[k], lineterm='', n=0) if x[:1] in '+-' and x[:3] not in ('+++', '---')]
            nalez += 1; print(f'  ❌ {nazev} · {k}: ' + ' ¦ '.join(x[:80] for x in d[:6]))
        for x in c[:3]: nalez += 1; print('  ❌ chyba skriptu:', x)
        print(('  ✅ ' if not nalez else '  → ') + nazev + (': žádné číslo se nezměnilo' if not nalez else f': {nalez} míst')); spatne += nalez
    print('VÝSLEDEK:', '✅ součty drží' if not spatne else f'❌ {spatne} míst'); return 1 if spatne else 0
if __name__ == '__main__': sys.exit(main())
