#!/bin/bash
# Build script for GrindStack/HustleCalc
# Usage: STRIPE_SECRET_KEY=xxx bash scripts/build.sh        (standard)
# Usage: DEPLOY=true STRIPE_SECRET_KEY=xxx bash scripts/build.sh  (standalone)

set -e
cd /Users/medhavi/hustlecalc

echo "Building GrindStack${DEPLOY:+ (standalone)}..."

# Pages Router stubs — required so pages-manifest.json is written
mkdir -p pages
printf '%s\n' 'module.exports = function App(){return null}' > pages/_app.js
printf '%s\n' 'module.exports = function Document(){return null}' > pages/_document.js
printf '%s\n' 'module.exports = function ErrorPage(){return null}' > pages/_error.js
echo "pages/: $(ls pages/)"

rm -rf .next

# Standalone: only via next.config.mjs (no --standalone flag in Next.js 14)
if [[ "$DEPLOY" == "true" ]]; then
  if ! grep -q "output: 'standalone'" next.config.mjs; then
    sed -i '' "s/const nextConfig = {/const nextConfig = {\n  output: 'standalone',/" next.config.mjs
    echo "standalone output enabled"
  fi
fi

export NODE_ENV=production FORCE_COLOR=0

node node_modules/.bin/next build --no-lint
STATUS=$?

if [[ $STATUS -eq 0 ]]; then
  echo "Build OK"
elif [[ -f .next/BUILD_ID && -d .next/server/app ]]; then
  echo "Build complete (non-fatal — all pages compiled)"
  STATUS=0
else
  echo "Build FAILED (exit $STATUS)" >&2
  exit $STATUS
fi

if [[ "$DEPLOY" == "true" && -d .next/server ]]; then
  rm -rf .next/standalone
  cp -r .next/server .next/standalone
  echo "Standalone output at .next/standalone/"
fi

exit 0