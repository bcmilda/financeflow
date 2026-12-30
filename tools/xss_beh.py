# FinanceFlow · běhový test A5 (S31, v13.14) – škodlivý text v datech se nesmí vykonat
#  Spuštění:  python3 tools/xss_beh.py        (potřebuje: pip install playwright; playwright install chromium)
#  Appka běží z disku pod falešným původem http://ff.local (bez serveru, bez sítě), lokální režim
#  s ukázkovými daty (tools/demo_data.js). Do textových polí (název, poznámka, obchod, položky účtenky,
#  podkategorie, štítky, popis…) vloží tři druhy útoku – značku <img onerror>, a "…" a '…' utržení
#  atributu – projde všech ~33 stránek a hledá v DOM vložené obsluhy události. Nález = chyba.
import json, os, sys, subprocess, mimetypes, datetime
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
demo = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'tools', 'demo_data.js'), datetime.date.today().isoformat()]))
TEXT = ('name', 'note', 'desc', 'creditor', 'store', 'receiptStore', 'subcat', 'itemSubcat', 'tags', 'tag', 'lender', 'title')
html = open(os.path.join(ROOT, 'app.html'), encoding='utf-8').read()
import re
PAGES = sorted(set(re.findall(r"showPage\('([a-z_-]+)'", html)))
def payload(v, tag):
    return {'tag': f"<img src=x onerror=__x('{tag}')>", 'dq': f"\" onmouseover=\"__x('{tag}')\" data-z=\"",
            'sq': f"' onmouseover='__x(\"{tag}\")' data-z='"}[v]
def priprav(v):
    d = json.loads(json.dumps(demo))
    def walk(o, c):
        if isinstance(o, dict):
            for k, x in list(o.items()):
                if isinstance(x, str) and k in TEXT: o[k] = (x or 'x') + payload(v, 'sub' if k in ('subcat', 'itemSubcat') else c + '.' + k)
                elif k == 'subs' and isinstance(x, list): o[k] = [(s or 'x') + payload(v, 'sub') if isinstance(s, str) else s for s in x]
                else: walk(x, c + '.' + k if not k[:1].isdigit() else c)
        elif isinstance(o, list):
            for x in o: walk(x, c)
    walk(d, ''); return d
def obsluz(route):
    u = urlparse(route.request.url)
    if u.hostname != 'ff.local': return route.abort()
    f = os.path.join(ROOT, u.path.lstrip('/') or 'app.html')
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    route.fulfill(status=200, body=open(f, 'rb').read(), headers={'Content-Type': 'application/javascript' if f.endswith('.js') else (mimetypes.guess_type(f)[0] or 'text/html')})
chyby = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for v in ('tag', 'dq', 'sq'):
        pg = b.new_page(viewport={'width': 1280, 'height': 900}); pg.route('**/*', obsluz)
        pg.add_init_script("window.__xh=[];window.__x=t=>{window.__xh.push(t)};")
        pg.goto('http://ff.local/app.html', wait_until='load')
        pg.evaluate("d=>localStorage.setItem('ff_v43_local',d)", json.dumps(priprav(v)))
        pg.reload(wait_until='load'); pg.wait_for_timeout(1200); pg.evaluate("()=>{try{signInLocal()}catch(e){}}"); pg.wait_for_timeout(1200)
        nalez = {}
        for s in PAGES:
            try:
                pg.evaluate("p=>showPage(p)", s); pg.wait_for_timeout(700)
                for h in pg.evaluate("""()=>[...document.querySelectorAll('[onmouseover*="__x"],img[onerror*="__x"]')].map(e=>e.outerHTML.slice(0,160))"""):
                    nalez.setdefault(h, s)
            except Exception as e: print('  ⚠️', v, s, str(e)[:100])
        spusteno = pg.evaluate("()=>window.__xh")
        for h, s in nalez.items(): print(f'  ❌ {v} [{s}] {h}')
        if spusteno: print(f'  ❌ {v} spuštěno: {sorted(set(spusteno))}')
        chyby += len(nalez) + len(spusteno)
        print(f'  {"✅" if not nalez and not spusteno else "❌"} {v}: {len(PAGES)} stránek, nálezů {len(nalez)}, spuštěno {len(spusteno)}')
        pg.close()
    b.close()
sys.exit(1 if chyby else 0)
