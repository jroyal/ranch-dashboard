#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -f dist/index.html
# Keep the Worker tooling and its build output separate from Vite.
pnpm --dir deploy install --frozen-lockfile
cd deploy
rm -rf ./dist
cp -R ../dist ./dist
cf deploy "$@"
