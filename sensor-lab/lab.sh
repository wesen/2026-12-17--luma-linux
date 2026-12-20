#!/bin/sh
# Opens the bench. Add --fake to work without glasses.
set -eu
cd "$(dirname "$0")"
test -d node_modules || pnpm install --frozen-lockfile
test web/build/lab.js -nt ui/lab.tsx -a web/build/lab.js -nt ui/stage.ts -a web/build/view.js -nt ui/view.ts || pnpm run build
exec python3 -u bench/server.py "$@"
