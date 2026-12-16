#!/bin/sh
D="${1:-dist}"
H="$D/index.html"
ng=0
ok(){ echo "OK   $1"; }
warn(){ echo "WARN $1"; echo "::warning::$1"; }
if [ ! -f "$H" ]; then echo "::error::$H missing"; exit 1; fi
echo "== dist =="
du -sh "$D"
wc -c < "$H" | awk '{print "index.html bytes:",$1}'
echo "== assets =="
if [ -f "$D/assets/ui.css" ]; then ok "assets/ui.css"; else warn "assets/ui.css not found"; fi
for f in layout tree tweaks hint display; do
  p="assets/$f.js"
  if [ -f "$D/$p" ]; then
    if node --check "$D/$p" 2>/tmp/verify-err.txt; then ok "$p syntax"; else echo "::error::$p has a syntax error"; cat /tmp/verify-err.txt; ng=1; fi
    if grep -q "$p" "$H"; then ok "$p referenced in index.html"; else warn "$p is not referenced in index.html"; fi
  else
    warn "$p not found"
  fi
done
echo "== config =="
if grep -q "__FIREBASE_" "$H" || grep -q "__GOOGLE_CLIENT_ID__" "$H"; then warn "Firebase/Google placeholders remain (secrets missing?)"; else ok "Firebase/Google config injected"; fi
if grep -q "apple-mobile-web-app-capable" "$H"; then ok "iOS home screen meta"; else warn "iOS home screen meta missing"; fi
echo "== fonts =="
if grep -q "fonts.googleapis.com" "$H"; then warn "still using Google Fonts (self-host skipped)"; else n=$(ls "$D"/fonts/*.woff2 2>/dev/null | wc -l); ok "fonts self-hosted: $n files"; fi
echo "== engine =="
if [ -d "$D/engine" ]; then ok "engine folder ($(du -sh "$D/engine" | cut -f1))"; else warn "engine folder missing"; fi
exit $ng
