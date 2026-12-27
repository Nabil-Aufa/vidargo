#!/usr/bin/env bash
# Regenerates the typed client in be/src/contract from the built contract.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -r "$tmp"' EXIT
out="$tmp/licence"

(cd "$root/sc" && stellar contract build >&2)
stellar contract bindings typescript --overwrite --output-dir "$out" \
  --wasm "$root/sc/target/wasm32v1-none/release/license.wasm" >&2
node "$root/sc/scripts/tidy-bindings.mjs" "$out/src/index.ts" "$root/be/src/contract/bindings.ts"
