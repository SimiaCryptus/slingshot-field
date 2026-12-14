#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SITES_ROOT="$(cd "$DIR/../../../../.." && pwd)"
HF_CLI="$SITES_ROOT/Games/.agents/skills/hyperframes/scripts/plugin-cli.mjs"
HF_CACHED="/home/andrew/.npm/_npx/a92f3e21dff93426/node_modules/.bin/hyperframes"

run_hf() {
  if [[ -n "${HF_BIN:-}" ]]; then
    "$HF_BIN" "$@"
  elif [[ -x "$HF_CACHED" ]]; then
    "$HF_CACHED" "$@"
  elif [[ -f "$HF_CLI" ]]; then
    node "$HF_CLI" "$@"
  else
    npx hyperframes "$@"
  fi
}

cd "$DIR"
node build-composition.mjs
run_hf check --json
OUT_PATH="$(node -e 'console.log(JSON.parse(require("fs").readFileSync("trailer.config.json","utf8")).outputPath || "../demo.mp4")')"
run_hf render --output "$OUT_PATH"
echo "[main-video] Rendered $OUT_PATH"
