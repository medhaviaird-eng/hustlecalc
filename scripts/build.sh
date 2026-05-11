#!/bin/bash
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/.."
export DEPLOY=true
exec node scripts/deploy-build.js
