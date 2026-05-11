#!/usr/bin/env node
/**
 * Prebuild script: creates Pages Router stub files before the build runs.
 * These stubs prevent PageNotFoundError during Next.js collectPageData phase.
 * The actual build is run by the `build` script in package.json.
 */
const fs = require('fs');
const path = require('path');

const cwd = process.cwd();
const pagesDir = path.join(cwd, 'pages');

// Pages Router stubs must exist BEFORE Next.js reads pages-manifest.json.
// Must be .js not .tsx to avoid Html import errors in the build worker.
if (!fs.existsSync(pagesDir)) fs.mkdirSync(pagesDir, { recursive: true });
fs.writeFileSync(path.join(pagesDir, '_app.js'), `export default function App({ Component, pageProps }) { return <Component {...pageProps} /> }`);
fs.writeFileSync(path.join(pagesDir, '_document.js'), `export default function Document() { return null }`);
fs.writeFileSync(path.join(pagesDir, '_error.js'), `export default function ErrorPage() { return null }`);

console.log('pages/:', fs.readdirSync(pagesDir).join(', '));
console.log('Prebuild complete (build step runs next)');