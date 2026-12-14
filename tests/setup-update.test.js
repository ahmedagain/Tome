'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const u=require('../main/updater');
const repo='ahmedagain/Tome',tag='v1.1.3',name='Tome-Setup.exe',url='https://github.com/'+repo+'/releases/download/'+tag+'/'+name;
test('official NSIS updater selects only exact asset, requires published integrity metadata',()=>{
  const a={name,size:83*1024*1024,browser_download_url:url,digest:'sha256:'+'a'.repeat(64)},r={tag_name:tag,assets:[a]},opts={platform:'win32',arch:'x64',repos:[repo]};
  assert.equal(u.pickAsset(r,opts).sha256,'a'.repeat(64));
  for(const bad of [{...a,digest:''},{...a,name:'Tome.zip'},{...a,browser_download_url:url.replace(repo,'other/Tome')},{...a,browser_download_url:url.replace(tag,'v1.1.2')}])assert.equal(u.pickAsset({...r,assets:[bad]},opts),null);
  assert.equal(u.pickAsset(r,{...opts,arch:'arm64'}),null);assert.equal(u.pickAsset({...r,draft:true},opts),null);
});
test('staged replacement targets only application files, not existing game data',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'tome-plan-'));
  try{const stage=path.join(root,'stage'),live=path.join(root,'live');fs.mkdirSync(stage);fs.mkdirSync(live);
    fs.writeFileSync(path.join(stage,'Tome.exe'),'MZfixture');fs.writeFileSync(path.join(stage,'LICENSE'),'licence');
    const pairs=u.planWindows({root:stage,files:['Tome.exe','LICENSE','data/config.json'],appRoot:live,realExe:path.join(live,'Tome.exe'),exeName:'Tome.exe'});
    assert.deepEqual(pairs.map(p=>path.basename(p[1])),['Tome.exe','LICENSE']);assert.throws(()=>u.planWindows({root:stage,files:['../evil.exe'],appRoot:live,realExe:path.join(live,'Tome.exe'),exeName:'Tome.exe'}));
  }finally{fs.rmSync(root,{recursive:true,force:true})}
});
test('actual Windows NSIS setup staging and replacement helper preserve data', {skip:process.platform!=='win32'||!process.env.TOME_TEST_SETUP},async()=>{
  const setup=path.resolve(process.env.TOME_TEST_SETUP),root=fs.mkdtempSync(path.join(os.tmpdir(),'Tome update test ')),stage=path.join(root,'staged'),live=path.join(root,'installed'),result=path.join(root,'result.json');
  try{
    const sha=crypto.createHash('sha256').update(fs.readFileSync(setup)).digest('hex');
    await assert.rejects(u.stageSetup(setup,path.join(root,'bad'),'0'.repeat(64)),/checksum/);
    const files=await u.stageSetup(setup,stage,sha);fs.mkdirSync(path.join(live,'data'),{recursive:true});
    fs.writeFileSync(path.join(live,'data','config.json'),'keep');fs.writeFileSync(path.join(live,'Tome.exe'),'MZold');
    const pairs=u.planWindows({root:stage,files,appRoot:live,realExe:path.join(live,'Tome.exe'),exeName:'Tome.exe'}),script=path.join(root,'helper.ps1'),keepDir=path.join(root,'backup');
    const run=p=>{fs.writeFileSync(script,'\ufeff'+u.windowsScript({kind:'update',from:'1.1.2',to:'1.1.3',pairs:p,keepDir,waitPid:0,resultFile:result,logFile:path.join(root,'helper.log'),retries:0}));execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script],{timeout:30000,windowsHide:true});return JSON.parse(fs.readFileSync(result,'utf8'))};
    // Force second copy to fail, and confirm the first file was restored.
    const failed=run([pairs[0],[path.join(root,'missing'),path.join(live,'missing')]]);assert.equal(failed.ok,false);assert.equal(fs.readFileSync(path.join(live,'Tome.exe'),'utf8'),'MZold');
    const ok=run(pairs);assert.equal(ok.ok,true);assert.equal(fs.readFileSync(path.join(live,'data','config.json'),'utf8'),'keep');
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(live,'Tome.exe'))).digest('hex'),crypto.createHash('sha256').update(fs.readFileSync(path.join(stage,'Tome.exe'))).digest('hex'));
  }finally{fs.rmSync(root,{recursive:true,force:true})}
});
