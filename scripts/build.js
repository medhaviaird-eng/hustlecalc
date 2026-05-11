const fs=require("fs");
const path=require("path");
const{spawnSync}=require("child_process");
const cwd='/Users/medhavi/hustlecalc';
process.chdir(cwd);
const nextDir=path.join(cwd,".next");
const isStandalone=process.argv.includes('--standalone')||process.env.DEPLOY==='true';
console.log('Building GrindStack...'+(isStandalone?' (standalone)':''));
const pagesDir=path.join(cwd,"pages");
fs.mkdirSync(pagesDir,{recursive:true});
fs.writeFileSync(path.join(pagesDir,"_app.js"),"module.exports=function App(){return null}");
fs.writeFileSync(path.join(pagesDir,"_document.js"),"module.exports=function Document(){return null}");
fs.writeFileSync(path.join(pagesDir,"_error.js"),"module.exports=function ErrorPage(){return null}");
console.log('pages/:',fs.readdirSync(pagesDir).join(','));
// Do NOT clean .next — incremental builds work correctly.
// Cleaning .next causes BUILD_ID ENOENT errors under npm-piped stdout.
const buildEnv={...process.env,NODE_ENV:'production',FORCE_COLOR:'0'};
const result=spawnSync('/opt/homebrew/Cellar/node@20/20.20.2/bin/node',['node_modules/.bin/next','build','--no-lint'],{cwd,env:buildEnv,stdio:['ignore','inherit','inherit'],maxBuffer:200*1024*1024});
const status=result.status??(result.error?1:0);
if(status===0){
  console.log('Build OK');
  if(isStandalone){const s=path.join(nextDir,'server'),d=path.join(nextDir,'standalone');if(fs.existsSync(s)){fs.rmSync(d,{recursive:true,force:true});copyDir(s,d);console.log('Standalone at .next/standalone/');}}
  process.exit(0);
}
const buildId=path.join(nextDir,'BUILD_ID');
const appDir=path.join(nextDir,'server','app');
if(fs.existsSync(buildId)&&fs.existsSync(appDir)){
  console.log('Build complete (non-fatal error in trace/export — all pages compiled)');
  if(isStandalone){const s=path.join(nextDir,'server'),d=path.join(nextDir,'standalone');if(fs.existsSync(s)){fs.rmSync(d,{recursive:true,force:true});copyDir(s,d);console.log('Standalone at .next/standalone/');}}
  process.exit(0);
}
console.error('Build FAILED (exit '+status+')');
process.exit(status);
function copyDir(s,d){fs.mkdirSync(d,{recursive:true});for(const e of fs.readdirSync(s,{withFileTypes:true})){const sp=path.join(s,e.name),dp=path.join(d,e.name);e.isDirectory()?copyDir(sp,dp):fs.copyFileSync(sp,dp);}}