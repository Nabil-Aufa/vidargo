#!/usr/bin/env bash
# Builds the contract and deploys it to Stellar testnet.
# Usage: sc/scripts/deploy.sh <stellar-cli identity that pays and collects fees>
set -euo pipefail

operator="${1:?usage: deploy.sh <stellar-cli identity>}"
root="$(cd "$(dirname "$0")/../.." && pwd)"

# Circle's testnet USDC, https://developers.circle.com/stablecoins/usdc-contract-addresses
usdc="USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
token="$(stellar contract id asset --asset "$usdc" --network testnet)"
treasury="$(stellar keys address "$operator")"
config="$(node "$root/be/src/cli/contract-config.ts" "$token" "$treasury")"

cd "$root/sc"
stellar contract build >&2
stellar contract deploy \
  --wasm target/wasm32v1-none/release/license.wasm \
  --source-account "$operator" --network testnet \
  -- --config "$config"
