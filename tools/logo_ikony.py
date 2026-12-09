# FinanceFlow · v12.98 · tools/logo_ikony.py · 2026-12-08
# Logo „Finanční zdraví“ a všechny ikony z jednoho zdroje (SVG → PNG v Chromiu).
#   Ikona  = zlaté srdce-mince s EKG na fialovém podkladu (bez textu, čitelná i ve 32 px).
#   Logo   = oblouk FINANČNÍ ZDRAVÍ (mezera přesně nad středem srdce) + srdce + účtenka s grafem + FinanceFlow.
# Spuštění:  python3 tools/logo_ikony.py ikony            → icons/*.png, img/og.jpg (+ zdroje v doc/design/logo/)
#            python3 tools/logo_ikony.py play <složka>    → ikona-512.png + hlavni-grafika-1024x500.png
# Potřebuje: playwright (chromium), Pillow, písmo Inter Display / Inter.
import sys, os, math, asyncio, io

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIAL = '#1e0a3c'
f = lambda v: f'{v:.1f}'

DEFS = '''
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#1e0a3c"/><stop offset=".55" stop-color="#2d1060"/><stop offset="1" stop-color="#0d1a3a"/></linearGradient>
<linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="60" y1="20" x2="452" y2="470">
  <stop offset="0" stop-color="#fbe7a1"/><stop offset=".45" stop-color="#e8b84a"/><stop offset=".7" stop-color="#c8922e"/><stop offset="1" stop-color="#f3d27a"/></linearGradient>
<linearGradient id="goldT" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fde9a8"/><stop offset=".55" stop-color="#e6b445"/><stop offset="1" stop-color="#c58f2c"/></linearGradient>
<radialGradient id="glowZ"><stop offset="0" stop-color="#f5c451" stop-opacity=".22"/><stop offset="1" stop-color="#f5c451" stop-opacity="0"/></radialGradient>
<radialGradient id="mince" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff1bf"/><stop offset=".45" stop-color="#eebf52"/><stop offset="1" stop-color="#b9842a"/></radialGradient>
<linearGradient id="papir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf8f2"/><stop offset="1" stop-color="#e9e2d4"/></linearGradient>
<filter id="stin" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".45"/></filter>
'''

def pts(b): return ' '.join(f'{f(x)},{f(y)}' for x, y in b)

def ekg(x1, x2, y, h):
    """EKG: rovně – P – Q – vysoký R – hluboký S – T – rovně."""
    w = x2 - x1
    p = lambda t, dy: (x1 + t*w, y + dy*h)
    return [p(0,0), p(0.14,0), p(0.19,-0.12), p(0.24,0), p(0.29,0.10), p(0.37,-0.95),
            p(0.45,0.60), p(0.51,0), p(0.61,-0.16), p(0.70,0), p(1,0)]

def srdce(cx, cy, s, sx=1.12):
    k = lambda x, y: f'{f(cx + x*s*sx)},{f(cy + y*s)}'
    return (f'M{k(0,0.32)} C{k(0,0.05)} {k(-0.52,-0.18)} {k(-0.52,-0.48)} '
            f'C{k(-0.52,-0.92)} {k(0,-0.92)} {k(0,-0.5)} '
            f'C{k(0,-0.92)} {k(0.52,-0.92)} {k(0.52,-0.48)} '
            f'C{k(0.52,-0.18)} {k(0,0.05)} {k(0,0.32)} Z')

def srdce_mince(cx, cy, s, ekg_w=0.062, stin=True):
    """Zlaté srdce-mince s vyrytým EKG. Střed obrysu (svisle) je v cy − 0.245 s."""
    d = srdce(cx, cy, s); d2 = srdce(cx, cy, s*0.875)
    b = ekg(cx - 0.42*s, cx + 0.42*s, cy - 0.34*s, 0.32*s)
    st = ' filter="url(#stin)"' if stin else ''
    return (f'<path d="{d}" fill="url(#mince)"{st}/>'
            f'<path d="{d2}" fill="none" stroke="#a9761f" stroke-width="{f(s*0.024)}" opacity=".7"/>'
            f'<polyline points="{pts(b)}" fill="none" stroke="#fff6d6" stroke-width="{f(s*(ekg_w+0.008))}" stroke-linecap="round" stroke-linejoin="round" opacity=".55" transform="translate(0,{f(s*0.014)})"/>'
            f'<polyline points="{pts(b)}" fill="none" stroke="{FIAL}" stroke-width="{f(s*ekg_w)}" stroke-linecap="round" stroke-linejoin="round"/>')

def pozadi(W=512, H=512, tecky=True):
    t = ''
    if tecky:
        t = ''.join(f'<circle cx="{x*W/512:.0f}" cy="{y*H/512:.0f}" r="2.6" fill="#fff" opacity=".10"/>'
                    for x, y in [(62,66),(452,74),(70,300),(446,292),(256,34),(110,170),(400,170)])
    return f'<rect width="{W}" height="{H}" fill="url(#bg)"/>{t}'

def uctenka():
    x1, x2, yt, yb = 150, 362, 70, 420
    zub = 7; w = (x2 - x1) / zub
    d = f'M{x1},{yt} L{x2},{yt} L{x2},{yb}'
    for i in range(zub):
        xr = x2 - i*w
        d += f' L{f(xr - w/2)},{yb - 18} L{f(xr - w)},{yb}'
    d += ' Z'
    radky = ''.join(f'<rect x="{x1+28}" y="{y}" width="{wd}" height="14" rx="7" fill="#c9bfae"/>'
                    f'<rect x="{x2-62}" y="{y}" width="34" height="14" rx="7" fill="#c9bfae"/>'
                    for y, wd in [(112, 96), (146, 70), (180, 110)])
    b = [(x1+22, 370), (x1+62, 370), (x1+80, 336), (x1+100, 398), (x1+120, 300), (x1+148, 318), (x1+178, 252), (x2+14, 196)]
    return (f'<path d="{d}" fill="url(#papir)"/>{radky}'
            f'<polyline points="{pts(b)}" fill="none" stroke="#5b21b6" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="{x2+14}" cy="196" r="26" fill="url(#gold)" stroke="{FIAL}" stroke-width="6"/>')

def ucet(x, y, sc, rot):
    return f'<g transform="translate({x},{y}) rotate({rot}) scale({sc}) translate(-256,-245)" filter="url(#stin)">{uctenka()}</g>'

PISMO = 'font-family="Inter Display, Inter" font-weight="800"'

def oblouk(cx, cy, r, levy, pravy, size, a1=200, a2=340, mezera=24, idp='arc'):
    """Dvě slova na oblouku, mezera mezi nimi přesně nad cx (= střed srdce)."""
    q = lambda a: (cx + r*math.cos(math.radians(a)), cy + r*math.sin(math.radians(a)))
    (x1, y1), (x2, y2) = q(a1), q(a2)
    stred = r * math.radians(a2 - a1) / 2
    t = f'{PISMO} font-size="{size}" letter-spacing="5" fill="url(#goldT)"'
    return (f'<path id="{idp}" d="M{f(x1)},{f(y1)} A{r},{r} 0 0 1 {f(x2)},{f(y2)}" fill="none"/>'
            f'<text {t}><textPath href="#{idp}" startOffset="{f(stred - mezera/2 + 2.5)}" text-anchor="end">{levy}</textPath></text>'
            f'<text {t}><textPath href="#{idp}" startOffset="{f(stred + mezera/2)}" text-anchor="start">{pravy}</textPath></text>')

def napis(x, y, size, anchor='middle'):
    return (f'<text x="{x}" y="{y}" text-anchor="{anchor}" {PISMO} font-size="{size}" letter-spacing="-1">'
            f'<tspan fill="#ffffff">Finance</tspan><tspan fill="url(#goldT)">Flow</tspan></text>')

GLOW = '<circle cx="256" cy="256" r="240" fill="url(#glowZ)"/>'

def logo_obsah():
    return (pozadi() + GLOW + oblouk(256, 330, 240, 'FINANČNÍ', 'ZDRAVÍ', 36)
            + ucet(388, 286, 0.34, 14) + srdce_mince(256, 314, 208) + napis(256, 476, 58))

def ikona_obsah(s, tecky=True, ekg_w=0.062):
    cy = 256 + 0.245*s            # svislý střed srdce = střed obrázku
    return pozadi(tecky=tecky) + GLOW + srdce_mince(256, cy, s, ekg_w)

def svg(obsah, W=512, H=512, zaobleni=0):
    clip = ''
    if zaobleni:
        clip = f'<clipPath id="ro"><rect width="{W}" height="{H}" rx="{zaobleni}"/></clipPath>'
        obsah = f'<g clip-path="url(#ro)">{obsah}</g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
            f'<defs>{DEFS}{clip}</defs>{obsah}</svg>')

def graf_play():
    """Hlavní grafika Google Play 1024 × 500: logo vlevo, text vpravo."""
    W, H = 1024, 500
    lg = (oblouk(256, 330, 240, 'FINANČNÍ', 'ZDRAVÍ', 36, idp='arcp') + ucet(388, 286, 0.34, 14)
          + srdce_mince(256, 314, 208))
    t = (f'<text x="468" y="200" {PISMO} font-size="80" letter-spacing="-2"><tspan fill="#fff">Finance</tspan><tspan fill="url(#goldT)">Flow</tspan></text>'
         f'<text x="471" y="260" font-family="Inter" font-weight="600" font-size="33" fill="#f3d27a">Rozpočet, výdaje a účtenky</text>'
         f'<text x="471" y="302" font-family="Inter" font-weight="600" font-size="33" fill="#f3d27a">pod kontrolou</text>'
         f'<text x="471" y="360" font-family="Inter" font-weight="500" font-size="21" fill="#cfc6e8">Skenování účtenek · Rozpočty · Půjčky · Přehledy</text>')
    obsah = (pozadi(W, H) + f'<circle cx="230" cy="250" r="280" fill="url(#glowZ)"/>'
             + f'<g transform="translate(0,40) scale(0.9)">{lg}</g>' + t)
    return svg(obsah, W, H)

async def vykresli(ulohy):
    """ulohy = [(svg_text, sirka, vyska, cesta, meritko)]"""
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for s, W, H, cesta, sc in ulohy:
            pg = await br.new_page(viewport={'width': W, 'height': H}, device_scale_factor=sc)
            await pg.set_content(f'<html><body style="margin:0;background:transparent">{s}</body></html>')
            await pg.wait_for_timeout(200)
            await pg.screenshot(path=cesta, clip={'x': 0, 'y': 0, 'width': W, 'height': H}, omit_background=True)
            await pg.close()
        await br.close()

def zmensi(src, dst, size, rgb=False):
    from PIL import Image
    im = Image.open(src)
    im = im.resize((size, size), Image.LANCZOS)
    if rgb: im = im.convert('RGB')
    im.save(dst, optimize=True)

def ikony():
    ic = os.path.join(KOREN, 'icons'); ds = os.path.join(KOREN, 'doc', 'design', 'logo')
    os.makedirs(ds, exist_ok=True)
    tmp = '/tmp/ff_ikony'; os.makedirs(tmp, exist_ok=True)
    zdroje = {
        'any':      svg(ikona_obsah(330)),                        # v12.98: celý čtverec – průhledné rohy byly v prohlížeči bílé oblouky; zaoblení dělá systém
        'maskable': svg(ikona_obsah(262)),                        # celý čtverec, obsah v bezpečném kruhu 80 %
        'apple':    svg(ikona_obsah(300)),                        # iOS si zaoblí sám, bez průhlednosti
        'favicon':  svg(ikona_obsah(400, tecky=False, ekg_w=0.10), zaobleni=96),
        'logo':     svg(logo_obsah()),
    }
    for k, s in zdroje.items():
        open(os.path.join(ds, f'{k}.svg'), 'w', encoding='utf-8').write(s)
    asyncio.run(vykresli([(zdroje[k], 512, 512, f'{tmp}/{k}.png', 2) for k in zdroje]))
    zmensi(f'{tmp}/any.png', f'{ic}/icon-512.png', 512)
    zmensi(f'{tmp}/any.png', f'{ic}/icon-192.png', 192)
    zmensi(f'{tmp}/maskable.png', f'{ic}/icon-maskable-512.png', 512, rgb=True)
    zmensi(f'{tmp}/maskable.png', f'{ic}/icon-maskable-192.png', 192, rgb=True)
    zmensi(f'{tmp}/apple.png', f'{ic}/apple-touch-icon-180.png', 180, rgb=True)
    zmensi(f'{tmp}/favicon.png', f'{ic}/favicon-32.png', 32)
    zmensi(f'{tmp}/favicon.png', f'{ic}/favicon-16.png', 16)
    zmensi(f'{tmp}/logo.png', os.path.join(ds, 'logo-financni-zdravi-1024.png'), 1024, rgb=True)
    og_obrazek(os.path.join(KOREN, 'img', 'og.jpg'))
    print('ok – icons/ (7 souborů) + img/og.jpg + doc/design/logo/')

def og_obrazek(cesta):
    """Náhled odkazu (og:image) 1200 × 630: logo vlevo, název a hlavní funkce vpravo (v12.98)."""
    W, H = 1200, 630
    lg = (oblouk(256, 330, 240, 'FINANČNÍ', 'ZDRAVÍ', 36, idp='arco') + ucet(388, 286, 0.34, 14) + srdce_mince(256, 314, 208))
    t = (f'<text x="560" y="250" {PISMO} font-size="96" letter-spacing="-2"><tspan fill="#fff">Finance</tspan><tspan fill="url(#goldT)">Flow</tspan></text>'
         f'<text x="564" y="322" font-family="Inter" font-weight="600" font-size="38" fill="#f3d27a">Tvoje finanční zdraví</text>'
         f'<text x="564" y="368" font-family="Inter" font-weight="600" font-size="38" fill="#f3d27a">na jednom místě</text>'
         f'<text x="564" y="436" font-family="Inter" font-weight="500" font-size="26" fill="#cfc6e8">Účtenky · Rozpočty · Do výplaty · Půjčky</text>'
         f'<text x="564" y="476" font-family="Inter" font-weight="500" font-size="26" fill="#cfc6e8">Osobní inflace z tvých nákupů</text>'
         f'<text x="564" y="560" font-family="Inter" font-weight="700" font-size="26" fill="#ffffff" opacity=".85">financeflow.cz</text>')
    obsah = pozadi(W, H) + '<circle cx="270" cy="315" r="330" fill="url(#glowZ)"/>' + f'<g transform="translate(20,95) scale(1.05)">{lg}</g>' + t
    tmp = '/tmp/ff_og.png'
    asyncio.run(vykresli([(svg(obsah, W, H), W, H, tmp, 1)]))
    from PIL import Image
    Image.open(tmp).convert('RGB').save(cesta, quality=88, optimize=True)

def play(out):
    os.makedirs(out, exist_ok=True)
    tmp = '/tmp/ff_play'; os.makedirs(tmp, exist_ok=True)
    asyncio.run(vykresli([(svg(ikona_obsah(310)), 512, 512, f'{tmp}/ikona.png', 1),
                          (graf_play(), 1024, 500, f'{tmp}/graf.png', 1)]))
    from PIL import Image
    Image.open(f'{tmp}/ikona.png').convert('RGB').save(os.path.join(out, 'ikona-512.png'), optimize=True)
    Image.open(f'{tmp}/graf.png').convert('RGB').save(os.path.join(out, 'hlavni-grafika-1024x500.png'), optimize=True)
    print('ok – ikona-512.png + hlavni-grafika-1024x500.png')

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'play':
        play(sys.argv[2] if len(sys.argv) > 2 else '.')
    else:
        ikony()
