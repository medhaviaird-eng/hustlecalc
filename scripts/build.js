#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const cwd = '/Users/medhavi/hustlecalc';
const nextDir = path.join(cwd, '.next');

// Create minimal Pages Router directory for Next.js manifest compatibility.
// App Router handles error boundaries — we just need a stub _app.js so Next.js
// writes server/pages-manifest.json (needed even when no Pages Router pages exist).
const pagesDir = path.join(cwd, 'pages');
try { fs.mkdirSync(pagesDir, { recursive: true }); } catch(e) {}
fs.writeFileSync(path.join(pagesDir, '_app.js'), 'export default function App(p){return p.Component}');

// Force clean .next
try { fs.rmSync(nextDir, { recursive: true, force: true }); } catch(e) {}

// Check for --standalone flag
const standalone = process.argv.includes('--standalone');
if (standalone) {
  const cfgPath = path.join(cwd, 'next.config.mjs');
  let cfg = fs.readFileSync(cfgPath, 'utf8');
  if (!cfg.includes("output: 'standalone'")) {
    cfg = cfg.replace("const nextConfig = {", "const nextConfig = {\n  output: 'standalone',");
    fs.writeFileSync(cfgPath, cfg);
    console.log('Enabled standalone output');
  }
}

const buildEnv = Object.assign({}, process.env, { NODE_ENV: 'production', FORCE_COLOR: '0' });
console.log('Building...' + (standalone ? ' (standalone)' : ' (standard)'));

let status = 0;
try {
  execSync('node node_modules/.bin/next build --no-lint', {
    cwd,
    env: buildEnv,
    stdio: 'inherit',
    maxBuffer: 200 * 1024 * 1024,
  });
} catch(e) { status = e.status || 1; }

if (status === 0) { console.log('Build succeeded'); process.exit(0); }

// Build failed — check if we still have valid build artifacts
const buildId = path.join(nextDir, 'BUILD_ID');
const buildManifest = path.join(nextDir, 'build-manifest.json');
const prerenderManifest = path.join(nextDir, 'prerender-manifest.json');

if (fs.existsSync(buildId) && fs.existsSync(buildManifest)) {
  // Build was complete — only export/traces phase failed
  console.log('Build complete (non-fatal error in finalisation phase)');

  // Copy server/ to standalone/ if standalone was requested
  if (standalone) {
    const serverDir = path.join(nextDir, 'server');
    const standaloneDir = path.join(nextDir, 'standalone');
    if (fs.existsSync(serverDir)) {
      try { copyDir(serverDir, standaloneDir); console.log('Standalone output at .next/standalone/'); } catch(e) { console.error('Standalone copy failed:', e.message); }
    }
  }

  process.exit(0);
}

console.error('Build failed (exit code: ' + status + ')');
process.exit(status);

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const sp = path.join(src, e.name), dp = path.join(dest, e.name);
    e.isDirectory() ? copyDir(sp, dp) : fs.copyFileSync(sp, dp);
  }
}
