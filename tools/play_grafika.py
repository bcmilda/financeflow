# FinanceFlow · v12.96 · tools/play_grafika.py · 2026-12-07
# Grafika pro Google Play: ikona 512×512 (celý čtverec, zaoblení dělá Google) a hlavní grafika 1024×500.
# Od v12.96 kreslí nové logo „Finanční zdraví“ (zlaté srdce-mince s EKG) – zdroj je tools/logo_ikony.py.
# Spuštění: python3 tools/play_grafika.py <výstupní složka>
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from logo_ikony import play

play(sys.argv[1] if len(sys.argv) > 1 else '.')
