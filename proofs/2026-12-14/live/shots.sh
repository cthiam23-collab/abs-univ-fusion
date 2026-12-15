#!/usr/bin/env bash
# Take one production screenshot per checked page into this folder.
# Headless Chromium needs an absolute Windows path for --screenshot.
set -u
BASE="https://www.abs-univ.com"
CHROME="$HOME/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe"
OUT='C:\Users\tapha\.config\freebuff-desktop\local-projects\53ea5990-8700-4528-b9f3-6ca22c80f3cc\abs-univ-fusion\proofs\2026-12-14\live'
PROFILE=$(mktemp -d)

shot() {
  local name=$1 path=$2
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --user-data-dir="$PROFILE" --virtual-time-budget=9000 --window-size=1280,1500 \
    --screenshot="$OUT\\$name.png" "$BASE$path" >/dev/null 2>&1
  if [ -s "$(dirname "$0")/$name.png" ]; then
    echo "  ok   $name.png  $path"
  else
    echo "  FAIL $name.png  $path"
  fi
}

echo "screenshots: $(date -u)"
shot master-mba-fr            /programs/masters/mba
shot master-mba-en            /en/programs/masters/mba
shot master-finance-fr        /programs/masters/finance-entreprise-ingenierie-financiere
shot master-finance-en        /en/programs/masters/finance-entreprise-ingenierie-financiere
shot master-relations-fr      /programs/masters/relations-affaires-internationales
shot master-relations-en      /en/programs/masters/relations-affaires-internationales
shot master-defense-fr        /programs/masters/strategie-politique-defense
shot master-defense-en        /en/programs/masters/strategie-politique-defense
shot master-informatique-fr   /programs/masters/ingenierie-informatique
shot master-informatique-en   /en/programs/masters/ingenierie-informatique
shot certifications-fr        /programs/masters/project-management/certifications
shot home-fr                  /
shot admissions-fr            /admissions

rm -rf "$PROFILE"
