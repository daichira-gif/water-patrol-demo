#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p evidence .cache/geography
exec > >(tee evidence/geography-download.log) 2>&1
npm install --save-dev --save-exact flatgeobuf@4.3.3 --no-audit --no-fund
python3 scripts/download-geography.py
node scripts/extract-geography.mjs
node scripts/integrate-geography.mjs
python3 scripts/download-geography.py tiles
