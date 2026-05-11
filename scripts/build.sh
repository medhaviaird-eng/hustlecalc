#!/bin/bash
cd "$(dirname "${BASH_SOURCE[0]}")/.."
export DEPLOY=true
exec node scripts/build.js
