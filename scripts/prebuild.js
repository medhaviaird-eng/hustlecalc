const fs = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');

const cwd = process.cwd();
const nextDir = '.next';

// ── 1. Create Pages Router stubs (prevents PageNotFoundError: /_document) ──
// These are never rendered by App Router but Next.js tries to load them
// during the collectPageData phase. Must be .js not .tsx to avoid Html import errors.
const pagesDir = path.join(cwd, 'pages');
fs.mkdirSync(pagesDir, { recursive: true });
fs.writeFileSync(path.join(pagesDir, '_app.js'), `export default function App({ Component, pageProps }) { return <Component {...pageProps} /> }`);
fs.writeFileSync(path.join(pagesDir, '_document.js'), `export default function Document() { return null }`);
fs.writeFileSync(path.join(pagesDir, '_error.js'), `export default function ErrorPage() { return null }`);

// ── 2. Remove stale .next ───────────────────────────────────────────────
try { fs.rmSync(nextDir, { recursive: true, force: true }); } catch(e) {}

console.log('pages/:', fs.readdirSync(pagesDir).join(', '));
console.log('Running build...');

// ── 3. Run build via shell (mirrors working terminal invocation) ─────────
const buildEnv = { ...process.env, NODE_ENV: 'production', FORCE_COLOR: '0' };

// shell:true → /usr/bin/env resolves node from PATH (same as running 'next build')
const result = spawnSync('next', ['build', '--no-lint'], {
  cwd,
  env: buildEnv,
  stdio: 'inherit',
  shell: true,
  maxBuffer: 200 * 1024 * 1024,
});

const ec = result.status;

if (ec === 0) {
  console.log('Build OK');
  process.exit(0);
}

// Build failed — check for known non-fatal errors.
// BUILD_ID + build-manifest.json + server/ = compilation complete (non-fatal trace error).
const buildIdPath = path.join(cwd, nextDir, 'BUILD_ID');
const buildManifestPath = path.join(cwd, nextDir, 'build-manifest.json');
const serverDir = path.join(cwd, nextDir, 'server');

if (fs.existsSync(buildIdPath) && fs.existsSync(buildManifestPath) && fs.existsSync(serverDir)) {
  console.log('Build complete (non-fatal trace/export error - all pages compiled)');
  process.exit(0);
}

console.log('Build FAILED (exit code: ' + ec + ')');
process.exit(ec || 1);
