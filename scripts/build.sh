#!/bin/bash
# build.sh — delegates to scripts/prebuild.js which:
#   1. Creates Pages Router stub files (prevents PageNotFoundError)
#   2. Cleans .next
#   3. Runs 'next build' via shell (same as terminal)
#   4. Exits 0 if BUILD_ID + build-manifest.json + server/ exist (compilation complete)
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/.."
node scripts/prebuild.js
