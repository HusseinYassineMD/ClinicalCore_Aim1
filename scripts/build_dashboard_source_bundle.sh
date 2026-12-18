#!/usr/bin/env bash
# Build exports/USC_ADRC_Dashboard_Source_Data_Bundle_<date>.zip for folder upload.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
DATE="$(date +%Y-%m-%d)"
OUT_DIR="$ROOT/exports"
ZIP="$OUT_DIR/USC_ADRC_Dashboard_Source_Data_Bundle_${DATE}.zip"
README="$OUT_DIR/DASHBOARD_SOURCE_BUNDLE_README.md"

mkdir -p "$OUT_DIR"
if [[ ! -f "$README" ]]; then
  echo "Missing $README"
  exit 1
fi

npm run build >/dev/null
echo "Building $ZIP ..."

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
STAGE="$TMP/bundle"
mkdir -p "$STAGE"
cp "$README" "$STAGE/DASHBOARD_SOURCE_BUNDLE_README.md"

for dir in data src/data public/data public/branding public/reports reports; do
  if [[ -d "$ROOT/$dir" ]]; then
    parent="$STAGE/$(dirname "$dir")"
    mkdir -p "$parent"
    rsync -a --exclude='*.code-workspace' "$ROOT/$dir/" "$STAGE/$dir/"
  fi
done

if [[ -d "$ROOT/assets/dashboard-screenshots" ]]; then
  mkdir -p "$STAGE/assets"
  rsync -a "$ROOT/assets/dashboard-screenshots/" "$STAGE/assets/dashboard-screenshots/"
fi
if [[ -d "$ROOT/assets/deck/export" ]]; then
  mkdir -p "$STAGE/assets/deck"
  rsync -a "$ROOT/assets/deck/export/" "$STAGE/assets/deck/export/"
fi

rm -f "$ZIP"
(
  cd "$STAGE"
  zip -rq "$ZIP" .
)
ls -lh "$ZIP"
echo "Done: $ZIP"