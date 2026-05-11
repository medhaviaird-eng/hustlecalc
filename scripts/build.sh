#!/bin/bash
# build.sh — delegates to scripts/build.js which handles the full build pipeline.
# build.js: creates Pages Router stubs, runs 'node node_modules/.bin/next build',
#           handles known non-fatal errors (BUILD_ID present = compilation complete).
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/.."
node scripts/build.js
