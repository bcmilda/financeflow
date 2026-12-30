# FinanceFlow · co_zmizelo.py · v13.32 (S31)
# Pojistka SKILL 144 (Milan: „nejdříve se mě musíš zeptat, pokud chceš takhle něco smazat“):
# porovná poslední vydanou verzi (git) s rozpracovanou a vypíše, co uživatel přestane vidět:
#   • texty (nadpisy karet, popisky, tlačítka), které v nové verzi nikde nejsou
#   • funkce, které zmizely
# Použití:  python3 tools/co_zmizelo.py [stará verze = HEAD] [nová verze = pracovní složka]
# Nic nerozhoduje. Ke každému řádku musí být odpověď: přejmenováno / přesunuto / Milan schválil. Jinak se ptát.
# Moduly administrace a worker se nečtou (obsahují e-mail účtu) – u nich platí ruční kontrola.
import re, subprocess, sys, os

VYNECH = {'admin.js', 'i18n.js'}
KOREN = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()

def soubory(ref):
    if ref: v = subprocess.run(['git', 'ls-tree', '-r', '--name-only', ref], capture_output=True, text=True, cwd=KOREN).stdout.split('\n')
    else: v = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True, cwd=KOREN).stdout.split('\n')
    return [f for f in v if (re.match(r'js/[^/]+\.js$', f) and os.path.basename(f) not in VYNECH) or f == 'app.html']

def obsah(ref, f):
    if ref: return subprocess.run(['git', 'show', f'{ref}:{f}'], capture_output=True, text=True, cwd=KOREN).stdout
    p = os.path.join(KOREN, f); return open(p, encoding='utf-8').read() if os.path.exists(p) else ''

def bez_komentaru(s):
    s = re.sub(r'<!--.*?-->', ' ', s, flags=re.S)
    s = re.sub(r'(?<![:\'"])/\*.*?\*/', ' ', s, flags=re.S)
    return '\n'.join(re.sub(r'(^|\s)//(?!\w+\.).*$', '', r) for r in s.split('\n'))

CZ = re.compile(r'[A-Za-zÁ-ž]{3,}')
def texty(s):
    s = bez_komentaru(s)
    s = re.sub(r'\$\{[^{}]*\}', '\x01', s)
    out = set()
    for t in re.findall(r'>([^<>`\x01]{4,160})(?=[<\x01`])', s) + re.findall(r"'([^'\\\n]{4,160})'", s):
        t = re.sub(r'\s+', ' ', t).strip(' ·:–-')
        if not CZ.search(t) or re.search(r'[{};=]|=>|\|\||&&|var\(|px|rgba|^[a-z][\w.-]*$|^[#.]|\)\s*[+.]|\w\.\w+\(|^\w+ \+', t): continue
        if not (re.search(r'[Á-ž]', t) or ' ' in t or t[:1].isupper()): continue
        out.add(t)
    return out

def funkce(s): return set(re.findall(r'^(?:async )?function (\w+)', s, flags=re.M))

def projdi(ref):
    T, F, vse = {}, {}, ''
    for f in soubory(ref):
        s = obsah(ref, f); vse += bez_komentaru(s)
        for t in texty(s): T.setdefault(t, f)
        for x in funkce(s): F.setdefault(x, f)
    return T, F, re.sub(r'\s+', ' ', vse)

stara = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
nova = sys.argv[2] if len(sys.argv) > 2 else None
T1, F1, _ = projdi(stara); T2, F2, vse2 = projdi(nova)
zt = sorted((f, t) for t, f in T1.items() if t not in T2 and t not in vse2)
zf = sorted((f, x) for x, f in F1.items() if x not in F2)
print(f'── CO ZMIZELO: {stara} → {nova or "rozpracovaná verze"} ──')
print(f'Texty ({len(zt)}):'); [print(f'  {f}: „{t}“') for f, t in zt]
print(f'Funkce ({len(zf)}):'); [print(f'  {f}: {x}()') for f, x in zf]
print('Ke každému řádku: přejmenováno / přesunuto / schváleno. Jinak se nejdřív zeptat Milana.' if zt or zf else 'Nic nezmizelo.')
