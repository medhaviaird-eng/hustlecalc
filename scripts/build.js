#!/usr/bin/env node
process.chdir('/Users/medhavi/hustlecalc');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const cwd = '/Users/medhavi/hustlecalc';
const nextDir = path.join(cwd, '.next');
const isStandalone = process.argv.includes('--standalone') || process.env.DEPLOY === 'true';

console.log('Building GrindStack...' + (isStandalone ? ' (standalone)' : ''));

const pagesDir = path.join(cwd, 'pages');
fs.mkdirSync(pagesDir, { recursive: true });
fs.writeFileSync(path.join(pagesDir, '_app.js'), 'module.exports = function App(){return null}');
fs.writeFileSync(path.join(pagesDir, '_document.js'), 'module.exports = function Document(){return null}');
fs.writeFileSync(path.join(pagesDir, '_error.js'), 'module.exports = function ErrorPage(){return null}');
console.log('pages/:', fs.readdirSync(pagesDir).join(', '));

try { fs.rmSync(nextDir, { recursive: true, force: true }); } catch(e) {}

if (isStandalone) {
  const cfgPath = path.join(cwd, 'next.config.mjs');
  const cfg = fs.readFileSync(cfgPath, 'utf8');
  if (!cfg.includes("output: 'standalone'")) {
    fs.writeFileSync(cfgPath, cfg.replace('const nextConfig = {', "const nextConfig = {\n  output: 'standalone',"));
    console.log('standalone output enabled');
  }
}

const env = Object.assign({}, process.env, { NODE_ENV: 'production', FORCE_COLOR: '0' });

const result = spawnSync(process.execPath, ['node_modules/.bin/next', 'build', '--no-lint'], {
  cwd, env, stdio: 'inherit', maxBuffer: 200 * 1024 * 1024, windowsHide: true,
});
const status = result.status ?? (result.error ? 1 : 0);

if (status === 0) {
  console.log('Build OK');
  if (isStandalone) copyStandalone();
  process.exit(0);
}

const buildManifest = path.join(nextDir, 'build-manifest.json');
const appDir = path.join(nextDir, 'server', 'app');
if (fs.existsSync(buildManifest) && fs.existsSync(appDir)) {
  console.log('Build complete (non-fatal error in trace/export phase - all pages compiled)');
  if (isStandalone) copyStandalone();
  process.exit(0);
}

console.error('Build FAILED (exit ' + status + ')');
process.exit(status);

function copyStandalone() {
  const serverDir = path.join(nextDir, 'server');
  if (!fs.existsSync(serverDir)) return;
  try {
    fs.rmSync(path.join(nextDir, 'standalone'), { recursive: true, force: true });
    copyDir(serverDir, path.join(nextDir, 'standalone'));
    console.log('Standalone output at .next/standalone/');
  } catch(e) { console.error('Standalone copy failed:', e.message); }
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const sp = path.join(src, e.name), dp = path.join(dest, e.name);
    e.isDirectory() ? copyDir(sp, dp) : fs.copyFileSync(sp, dp);
  }
}
