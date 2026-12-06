#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .cache/fontconfig evidence
# Windowsの既存フォントを読み取り専用で使用。コピー・配布・システム変更なし。
if [ -f /mnt/c/Windows/Fonts/meiryo.ttc ]; then
  cat > .cache/fonts.conf <<CONFIG
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig><dir>/mnt/c/Windows/Fonts</dir><dir>/usr/share/fonts</dir><cachedir>$PWD/.cache/fontconfig</cachedir></fontconfig>
CONFIG
  export FONTCONFIG_FILE="$PWD/.cache/fonts.conf"
fi
export LD_LIBRARY_PATH="$PWD/.cache/browser-libs/usr/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright"
exec node_modules/.bin/playwright test "$@"
