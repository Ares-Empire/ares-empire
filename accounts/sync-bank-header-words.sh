#!/usr/bin/env bash
# Copy the engine's header recognition into the PocketBase hooks.
# Usage: bash accounts/sync-bank-header-words.sh [path/to/aresium]
set -euo pipefail

aresium="${1:-$HOME/aresium}"
accounts="$(cd "$(dirname "$0")" && pwd)"
cp "$aresium/src/engine/readers/header-words.cjs" "$accounts/pb_hooks/lib/bank-header-words.js"
