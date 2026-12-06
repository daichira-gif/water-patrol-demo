#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p evidence
exec > >(tee evidence/verification.log) 2>&1
npm ci --no-audit --no-fund
npm run test
npm run build
npm run test:e2e
