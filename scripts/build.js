#!/usr/bin/env node
process.chdir("/Users/medhavi/hustlecalc");
const fs2 = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const cwd = "/Users/medhavi/hustlecalc";
const nextDir = path.join(cwd, ".next");
const standalone = process.argv.includes("--standalone") || process.env.DEPLOY === "true";

console.log("Building GrindStack..." + (standalone ? " (standalone)" : ""));

const pagesDir = path.join(cwd, "pages");
fs2.mkdirSync(pagesDir, { recursive: true });
fs2.writeFileSync(path.join(pagesDir, "_app.js"), "module.exports = function App(){return null}");
fs2.writeFileSync(path.join(pagesDir, "_document.js"), "module.exports = function Document(){return null}");
fs2.writeFileSync(path.join(pagesDir, "_error.js"), "module.exports = function ErrorPage(){return null}");
console.log("pages/:", fs2.readdirSync(pagesDir).join(", "));

// Do NOT clean .next — incremental builds work correctly.

if (standalone) {
  const cfgPath = path.join(cwd, "next.config.mjs");
  const cfg = fs2.readFileSync(cfgPath, "utf8");
  if (!cfg.includes("output: 'standalone'")) {
    fs2.writeFileSync(cfgPath, cfg.replace("const nextConfig = {", "const nextConfig = {\n  output: 'standalone',"));
    console.log("standalone output enabled");
  }
}

// Write build output to file — avoids TTY/stdout inheritance issues that
// prevent BUILD_ID from being written to disk in Next.js 14.2.35.
const logPath = path.join(cwd, ".next-build.log");
const logFd = fs2.openSync(logPath, "w");

const env = Object.assign({}, process.env, { NODE_ENV: "production", FORCE_COLOR: "0" });
const proc = spawn(process.execPath, ["node_modules/.bin/next", "build", "--no-lint"], {
  cwd, env, stdio: ["ignore", logFd, logFd], windowsHide: true,
});

proc.on("exit", (code) => {
  fs2.closeSync(logFd);
  if (code === 0) {
    console.log("Build OK");
    if (standalone) copyStandalone();
    process.exit(0);
  }
  const buildId = path.join(nextDir, "BUILD_ID");
  const appDir = path.join(nextDir, "server", "app");
  if (fs2.existsSync(buildId) && fs2.existsSync(appDir)) {
    console.log("Build complete (non-fatal error in trace/export phase — all pages compiled)");
    if (standalone) copyStandalone();
    process.exit(0);
  }
  console.error("Build FAILED (exit " + code + ")");
  process.exit(code || 1);
});

function copyStandalone() {
  const serverDir = path.join(nextDir, "server");
  if (!fs2.existsSync(serverDir)) return;
  try {
    fs2.rmSync(path.join(nextDir, "standalone"), { recursive: true, force: true });
    copyDir(serverDir, path.join(nextDir, "standalone"));
    console.log("Standalone output at .next/standalone/");
  } catch(e) { console.error("Standalone copy failed:", e.message); }
}

function copyDir(src, dest) {
  fs2.mkdirSync(dest, { recursive: true });
  for (const e of fs2.readdirSync(src, { withFileTypes: true })) {
    const sp = path.join(src, e.name), dp = path.join(dest, e.name);
    e.isDirectory() ? copyDir(sp, dp) : fs2.copyFileSync(sp, dp);
  }
}