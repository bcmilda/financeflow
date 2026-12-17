#!/usr/bin/env bash
# FinanceFlow · spuštění všech smoke testů · v12.88 · 2026-11-28
# Testy čtou soubory „vedle sebe“ (js/*.js, app.html, styles.css, worker, pravidla, data) –
# celá sada proto běží v ploché složce (CLAUDE.md, Session 28). Tento skript ji postaví
# a spustí každou sadu zvlášť. Výstup: seznam padajících sad a počet; exit 1 při chybě.
#   bash tools/spust_testy.sh            # vše
#   bash tools/spust_testy.sh v1287      # jen sady, jejichž název obsahuje „v1287“
set -u
REPO="$(cd "$(dirname "$0")/.." && pwd)"
FLAT="${FF_FLAT:-/tmp/ff_flat}"
rm -rf "$FLAT" && mkdir -p "$FLAT/data"
cp "$REPO"/js/*.js "$REPO"/tools/*.js "$REPO"/css/*.css "$FLAT"/
cp "$REPO"/*.html "$REPO"/*.json "$FLAT"/ 2>/dev/null
cp "$REPO"/cloudflare-worker/*.js "$FLAT"/ 2>/dev/null
cp "$REPO"/data/*.json "$FLAT"/data/ && cp "$REPO"/data/*.json "$FLAT"/ 2>/dev/null
[ -f "$REPO/database.rules.json" ] && cp "$REPO/database.rules.json" "$FLAT/database_rules.json"
[ -d "$REPO/node_modules" ] && ln -sfn "$REPO/node_modules" "$FLAT/node_modules"
cd "$FLAT" || exit 2
FILTR="${1:-}"
CHYBY=(); N=0
for t in smoke_*.js; do
  [ -n "$FILTR" ] && [[ "$t" != *"$FILTR"* ]] && continue
  N=$((N+1))
  if ! timeout 90 node "$t" > "$FLAT/.out_$t.txt" 2>&1; then CHYBY+=("$t"); fi
done
echo "Sad: $N · padá: ${#CHYBY[@]}"
for t in "${CHYBY[@]}"; do echo "  ❌ $t"; grep -m3 -E "❌|✗|Error" "$FLAT/.out_$t.txt" | sed 's/^/     /' | cut -c1-200; done
[ ${#CHYBY[@]} -eq 0 ]
