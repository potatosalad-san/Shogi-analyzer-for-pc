#!/bin/sh
DIST="$1"
HTML="$DIST/index.html"
URL=$(grep -o 'https://fonts.googleapis.com/css2[^"]*' "$HTML" | head -1 | sed 's/&amp;/\&/g' || true)
if [ -z "$URL" ]; then echo "no Google Fonts link; skip"; exit 0; fi
mkdir -p "$DIST/fonts"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
if ! curl -fsSL -A "$UA" "$URL" -o "$DIST/fonts/fonts.css"; then
  echo "CSS fetch failed; keep Google Fonts"; rm -rf "$DIST/fonts"; exit 0
fi
i=0
for u in $(grep -o 'https://fonts.gstatic.com/[^)]*' "$DIST/fonts/fonts.css" | sort -u); do
  i=$((i+1))
  f="font$i.woff2"
  if ! curl -fsSL "$u" -o "$DIST/fonts/$f"; then
    echo "font fetch failed; keep Google Fonts"; rm -rf "$DIST/fonts"; exit 0
  fi
  sed -i "s|$u|$f|g" "$DIST/fonts/fonts.css"
done
if [ "$i" -eq 0 ]; then echo "no font files found; keep Google Fonts"; rm -rf "$DIST/fonts"; exit 0; fi
sed -i 's|<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>|<link rel="stylesheet" href="fonts/fonts.css">|' "$HTML"
echo "self-hosted $i font files"
