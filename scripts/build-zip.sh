#!/usr/bin/env bash
# Packs the commons/ extension for both browsers:
#   dist/Commons-for-Canvas.zip          Chrome, Edge, Brave, Arc (Load unpacked)
#   dist/Commons-for-Canvas-firefox.xpi  Firefox (same code, Firefox manifest)
# Used by the GitHub release workflow and handy locally: ./scripts/build-zip.sh
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./commons/manifest.json').version")
rm -rf dist && mkdir -p dist/firefox

# Chrome
(cd commons && zip -rq "../dist/Commons-for-Canvas.zip" . -x ".*" -x "*/.*" -x "*.md")
cp dist/Commons-for-Canvas.zip "dist/Commons-for-Canvas-v${VERSION}.zip"

# Firefox: copy the source, swap in the Firefox manifest, zip as .xpi
rsync -a --exclude ".*" --exclude "*.md" commons/ dist/firefox/
node scripts/firefox-manifest.mjs commons/manifest.json dist/firefox/manifest.json
(cd dist/firefox && zip -rq "../Commons-for-Canvas-firefox.xpi" .)

echo "Built Chrome zip and Firefox xpi (v${VERSION})"
