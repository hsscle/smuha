#!/usr/bin/env bash
# Свіжа карта з OpenStreetMap і Overture Maps: завантажити, зібрати, перевірити і лише тоді замінити файли сайту.
# Запуск: bash tools/update.sh (раз на тиждень це робить GitHub, див. .github/workflows/map.yml)
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); T="$ROOT/tools"; W=${WORK:-$(mktemp -d)}; mkdir -p "$W/data" "$W/site"
MIRRORS=(https://overpass-api.de/api/interpreter https://overpass.private.coffee/api/interpreter https://maps.mail.ru/osm/tools/overpass/api/interpreter)
get(){ local q=$1 f="$W/data/$1.json" u n
  [ -s "$f" ] && [ "${KEEP:-}" = 1 ] && return 0
  for n in 1 2 3; do for u in "${MIRRORS[@]}"; do
    if curl -sSf -m 240 -A "smuha-map/1.0 (+https://github.com/hsscle/smuha)" -o "$f" --data-urlencode "data@$T/queries/$q.txt" "$u" && python3 -I -c 'import json,sys;d=json.load(open(sys.argv[1]));sys.exit(0 if d.get("elements") and not d.get("remark") else 1)' "$f"; then echo "$q $(stat -c %s "$f")"; sleep 4; return 0; fi
    sleep 10; done; sleep $((n*45)); done; echo "не завантажилось: $q" >&2; return 1; }
for q in "$T"/queries/*.txt; do get "$(basename "$q" .txt)"; done
cd "$W"; cp "$T"/*.py "$T/zones.json" .
# свіжі місця й будинки: Overture Maps (потрібен пакет duckdb)
if ! { [ "${KEEP:-}" = 1 ] && [ -s data/overture.json ] && [ -s data/bld9.json ]; }; then for n in 1 2 3; do python3 ov.py && break; [ $n = 3 ] && exit 1; sleep $((n*60)); done; fi
python3 build.py; python3 build2.py; python3 build3.py; python3 search.py; python3 build4.py; python3 build5.py; python3 places.py
node "$T/check.js" "$ROOT" "$W/site"
for f in roads meta ctl green land big buildings rails lamps addr poi towns park srv bays; do cp "$W/site/$f.json" "$ROOT/$f.json"; done
V=$(cat "$ROOT"/*.json "$ROOT/three.min.js" | md5sum | cut -c1-8); sed -i "s/smuha-map-[0-9a-f]\{8\}/smuha-map-$V/" "$ROOT/sw.js"
date +%F > "$ROOT/mapdate.txt"; echo "готово, карта $V"
