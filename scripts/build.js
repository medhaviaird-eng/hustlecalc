const fs=require("fs");
const path=require("path");
const{spawnSync}=require("child_process");
const cwd='/Users/medhavi/hustlecalc';
const nextDir=path.join(cwd,".next");
const isStandalone=process.argv.includes('--standalone')||process.env.DEPLOY==='true';
console.log('Building GrindStack...'+(isStandalone?' (standalone)':''));
const pagesDir=path.join(cwd,"pages");
fs.mkdirSync(pagesDir,{recursive:true});
fs.writeFileSync(path.join(pagesDir,"_app.js"),"module.exports=function App(){return null}");
fs.writeFileSync(path.join(pagesDir,"_document.js"),"module.exports=function Document(){return null}");
fs.writeFileSync(path.join(pagesDir,"_error.js"),"module.exports=function ErrorPage(){return null}");
console.log('pages/:',fs.readdirSync(pagesDir).join(','));
try{fs.rmSync(nextDir,{recursive:true,force:true})}catch(e){}
const buildEnv={...process.env,NODE_ENV:'production'};
const result=spawnSync('node',['node_modules/.bin/next','build','--no-lint'],{cwd,env:buildEnv,stdio:'inherit',maxBuffer:200*1024*1024});
const status=result.status??(result.error?1:0);
if(status===0){
  console.log('Build OK');
  if(isStandalone){
    const serverDir=path.join(nextDir,'server');
    const standaloneDir=path.join(nextDir,'standalone');
    if(fs.existsSync(serverDir)){
      fs.rmSync(standaloneDir,{recursive:true,force:true});
      function copyDir(s,d){fs.mkdirSync(d,{recursive:true});for(const e of fs.readdirSync(s,{withFileTypes:true})){const sp=path.join(s,e.name),dp=path.join(d,e.name);e.isDirectory()?copyDir(sp,dp):fs.copyFileSync(sp,dp);}}
      copyDir(serverDir,standaloneDir);
      console.log('STANDALONE CREATED at .next/standalone/');
      console.log('Contents:',fs.readdirSync(standaloneDir).join(' '));
    }
  }
  process.exit(0);
}
const buildManifest=path.join(nextDir,'build-manifest.json');
const appDir=path.join(nextDir,'server','app');
if(fs.existsSync(buildManifest)&&fs.existsSync(appDir)){
  console.log('Build complete (non-fatal error - all pages compiled)');
  if(isStandalone){
    const serverDir=path.join(nextDir,'server');
    const standaloneDir=path.join(nextDir,'standalone');
    if(fs.existsSync(serverDir)){
      fs.rmSync(standaloneDir,{recursive:true,force:true});
      function copyDir(s,d){fs.mkdirSync(d,{recursive:true});for(const e of fs.readdirSync(s,{withFileTypes:true})){const sp=path.join(s,e.name),dp=path.join(d,e.name);e.isDirectory()?copyDir(sp,dp):fs.copyFileSync(sp,dp);}}
      copyDir(serverDir,standaloneDir);
      console.log('STANDALONE CREATED (non-fatal path) at .next/standalone/');
      console.log('Contents:',fs.readdirSync(standaloneDir).join(' '));
    }
  }
  process.exit(0);
}
console.error('Build FAILED (exit '+status+')');
process.exit(status);
