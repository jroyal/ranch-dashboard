#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -f dist/index.html
for arg in "$@"; do
  case "$arg" in
    --mode|--mode=*|-m*|--prebuilt) echo "Use preview:upload for preview builds." >&2; exit 2 ;;
  esac
done
# Keep the Worker tooling and its build output separate from Vite.
pnpm --dir deploy install --frozen-lockfile
cd deploy
rm -rf ./dist
cp -R ../dist ./dist
if [[ ${1:-} == --preview-alias ]]; then
  cf workers versions create --mode preview "$@"
else
  cf deploy "$@"
fi
