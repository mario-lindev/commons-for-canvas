#!/usr/bin/env bash
# Packs the commons/ extension folder into dist/ as a Chrome-loadable zip.
# Used by the GitHub release workflow and handy locally: ./scripts/build-zip.sh
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./commons/manifest.json').version")
rm -rf dist && mkdir -p dist
(cd commons && zip -rq "../dist/Commons-for-Canvas.zip" . -x ".*" -x "*/.*" -x "*.md")
cp dist/Commons-for-Canvas.zip "dist/Commons-for-Canvas-v${VERSION}.zip"
echo "Built dist/Commons-for-Canvas.zip (v${VERSION}, $(unzip -l dist/Commons-for-Canvas.zip | tail -1 | awk '{print $2}') files)"
